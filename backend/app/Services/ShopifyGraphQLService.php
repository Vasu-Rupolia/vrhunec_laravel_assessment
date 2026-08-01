<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Exception;

class ShopifyGraphQLService
{
    protected string $url;
    protected string $token;

    public function __construct()
    {
        $domain = config('services.shopify.store_url', env('SHOPIFY_STORE_URL'));
        $version = config('services.shopify.api_version', env('SHOPIFY_API_VERSION', '2024-04'));
        $this->token = config('services.shopify.access_token', env('SHOPIFY_ACCESS_TOKEN'));

        $domain = str_replace(['https://', 'http://'], '', $domain);
        $this->url = "https://{$domain}/admin/api/{$version}/graphql.json";
    }

    /**
     * Common GraphQL request helper
     */
    private function request(string $query, array $variables = []): array
    {
        $response = Http::withoutVerifying()
            ->withHeaders([
                'X-Shopify-Access-Token' => $this->token,
                'Content-Type'           => 'application/json',
            ])
            ->post($this->url, [
                'query'     => $query,
                'variables' => $variables
            ]);

        if (!$response->successful()) {
            throw new Exception("Shopify API Error ({$response->status()}): " . $response->body());
        }

        return $response->json() ?? [];
    }

    /**
     * Create Product via GraphQL
     */
    public function createProduct(array $product): array
    {
        $mutation = <<<'GRAPHQL'
            mutation productCreate($input: ProductInput!) {
                productCreate(input: $input) {
                    product {
                        id
                        title
                        handle
                    }
                    userErrors {
                        field
                        message
                    }
                }
            }
            GRAPHQL;

        $tags = is_array($product['tags']) 
            ? $product['tags'] 
            : array_filter(array_map('trim', explode(',', $product['tags'] ?? '')));

        return $this->request($mutation, [
            'input' => [
                'title'           => $product['title'] ?? '',
                'handle'          => $product['handle'] ?? null,
                'descriptionHtml' => $product['body_html'] ?? '',
                'vendor'          => $product['vendor'] ?? '',
                'productType'     => $product['product_type'] ?? '',
                'tags'            => $tags,
            ]
        ]);
    }

    /**
     * Find product by handle
     */
    public function findProductByHandle(string $handle): ?array
    {
        $query = <<<'GRAPHQL'
            query findProduct($query: String!) {
                products(first: 1, query: $query) {
                    edges {
                        node {
                            id
                            title
                            handle
                        }
                    }
                }
            }
            GRAPHQL;

        $response = $this->request($query, [
            'query' => "handle:{$handle}"
        ]);

        return data_get($response, 'data.products.edges.0.node');
    }

    /**
     * Update Product
     */
    public function updateProduct(string $id, array $product): array
    {
        $mutation = <<<'GRAPHQL'
        mutation productUpdate($input: ProductInput!) {
            productUpdate(input: $input) {
                product {
                    id
                    title
                    handle
                }
                userErrors {
                    field
                    message
                }
            }
        }
        GRAPHQL;

        $tags = is_array($product['tags']) 
            ? $product['tags'] 
            : array_filter(array_map('trim', explode(',', $product['tags'] ?? '')));

        return $this->request($mutation, [
            'input' => [
                'id'              => $id,
                'title'           => $product['title'] ?? '',
                'descriptionHtml' => $product['body_html'] ?? '',
                'vendor'          => $product['vendor'] ?? '',
                'productType'     => $product['product_type'] ?? '',
                'tags'            => $tags,
            ]
        ]);
    }
}