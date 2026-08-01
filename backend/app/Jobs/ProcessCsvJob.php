<?php

namespace App\Jobs;

use App\Models\ErrorLog;
use App\Models\ImportRecord;
use App\Models\Product;
use App\Models\Upload;
use App\Services\ShopifyGraphQLService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use League\Csv\Reader;
use Throwable;

class ProcessCsvJob implements ShouldQueue
{
    use Queueable;

    public function __construct(public Upload $upload)
    {
    }

    public function handle(ShopifyGraphQLService $shopify): void
    {
        $this->upload->update(['status' => 'processing']);

        $path = storage_path('app/private/' . $this->upload->file_path);

        // Fallback for storage paths across OS
        if (!file_exists($path)) {
            $path = storage_path('app/' . $this->upload->file_path);
        }

        if (!file_exists($path)) {
            $this->upload->update(['status' => 'failed']);
            return;
        }

        $csv = Reader::createFromPath($path, 'r');
        $csv->setHeaderOffset(0);

        $records = iterator_to_array($csv->getRecords());
        $totalRecords = count($records);

        $this->upload->update(['total_records' => $totalRecords]);

        $processed = 0;
        $success = 0;
        $failed = 0;

        foreach ($records as $index => $record) {

            $importRecord = ImportRecord::create([
                'upload_id'  => $this->upload->id,
                'row_number' => $index + 2,
                'status'     => 'processing',
                'started_at' => now()
            ]);

            try {
                
                $handle = $record['Handle'] ?? null;
                $title = $record['Title'] ?? null;

                if (!$handle || !$title) {
                    throw new \Exception("Missing required CSV columns (Handle or Title) at row " . ($index + 2));
                }

                $product = Product::updateOrCreate(
                    ['handle' => $handle],
                    [
                        'title'               => $title,
                        'body_html'           => $record['Body HTML'] ?? '',
                        'vendor'              => $record['Vendor'] ?? '',
                        'product_type'        => $record['Product Type'] ?? '',
                        'tags'                => $record['Tags'] ?? '',
                        'published'           => strtoupper($record['Published'] ?? '') === 'TRUE',
                        'sku'                 => $record['Variant SKU'] ?? null,
                        'price'               => $record['Variant Price'] ?? 0,
                        'compare_at_price'    => $record['Variant Compare At Price'] ?? null,
                        'requires_shipping'   => strtoupper($record['Variant Requires Shipping'] ?? '') === 'TRUE',
                        'taxable'             => strtoupper($record['Variant Taxable'] ?? '') === 'TRUE',
                        'inventory_tracker'   => $record['Variant Inventory Tracker'] ?? null,
                        'inventory_qty'       => (int) ($record['Variant Inventory Qty'] ?? 0),
                        'inventory_policy'    => $record['Variant Inventory Policy'] ?? 'deny',
                        'fulfillment_service' => $record['Variant Fulfillment Service'] ?? 'manual',
                        'weight'              => $record['Variant Weight'] ?? 0,
                        'weight_unit'         => $record['Variant Weight Unit'] ?? 'kg',
                        'image_src'           => $record['Image Src'] ?? null,
                        'image_position'      => $record['Image Position'] ?? null,
                        'image_alt_text'      => $record['Image Alt Text'] ?? null,
                    ]
                );

                $response = null;
                $userErrors = [];

                if (!empty($product->shopify_product_id)) {
                    // Update Product directly if ID exists
                    $response = $shopify->updateProduct(
                        $product->shopify_product_id,
                        [
                            'title'        => $product->title,
                            'body_html'    => $product->body_html,
                            'vendor'       => $product->vendor,
                            'product_type' => $product->product_type,
                            'tags'         => $product->tags,
                        ]
                    );

                    $userErrors = data_get($response, 'data.productUpdate.userErrors', []);

                } else {
                    // Creating product draft/item
                    $response = $shopify->createProduct([
                        'title'        => $product->title,
                        'handle'       => $product->handle,
                        'body_html'    => $product->body_html,
                        'vendor'       => $product->vendor,
                        'product_type' => $product->product_type,
                        'tags'         => $product->tags,
                    ]);

                    if (!empty($response['errors'])) {
                        throw new \Exception(json_encode($response['errors']));
                    }

                    $userErrors = data_get($response, 'data.productCreate.userErrors', []);

                    if (!empty($userErrors)) {
                        $duplicateHandle = collect($userErrors)->contains(function ($error) {
                            $msg = strtolower($error['message'] ?? '');
                            return str_contains($msg, 'handle') && (str_contains($msg, 'already') || str_contains($msg, 'taken'));
                        });

                        if (!$duplicateHandle) {
                            throw new \Exception(json_encode($userErrors));
                        }

                        // Product already exists on Shopify -> Finding and updating local record
                        $existing = $shopify->findProductByHandle($product->handle);

                        if (!$existing || empty($existing['id'])) {
                            throw new \Exception('Shopify product found duplicate but lookup by handle failed.');
                        }

                        $product->update(['shopify_product_id' => $existing['id']]);

                        $response = $shopify->updateProduct(
                            $existing['id'],
                            [
                                'title'        => $product->title,
                                'body_html'    => $product->body_html,
                                'vendor'       => $product->vendor,
                                'product_type' => $product->product_type,
                                'tags'         => $product->tags,
                            ]
                        );

                        $userErrors = data_get($response, 'data.productUpdate.userErrors', []);
                    } else {
                        $shopifyProductId = data_get($response, 'data.productCreate.product.id');

                        if (!$shopifyProductId) {
                            throw new \Exception('Shopify product ID not returned from API response.');
                        }

                        $product->update(['shopify_product_id' => $shopifyProductId]);
                    }
                }

                // Global Response Verification
                if (!empty($response['errors'])) {
                    throw new \Exception(json_encode($response['errors']));
                }

                if (!empty($userErrors)) {
                    throw new \Exception(json_encode($userErrors));
                }

                $importRecord->update([
                    'product_id'   => $product->id,
                    'status'       => 'successful',
                    'completed_at' => now()
                ]);

                $success++;

            } catch (Throwable $e) {
                $importRecord->update([
                    'status'        => 'failed',
                    'error_message' => $e->getMessage(),
                    'completed_at'  => now(),
                ]);

                ErrorLog::create([
                    'import_record_id' => $importRecord->id,
                    'message'          => $e->getMessage(),
                    'context'          => [
                        'row'    => $index + 2,
                        'record' => $record,
                    ],
                ]);

                $failed++;
            }

            $processed++;

            $this->upload->update([
                'processed_records'  => $processed,
                'successful_records' => $success,
                'failed_records'     => $failed,
            ]);
        }

        $this->upload->update([
            'status' => 'completed',
        ]);
    }
}