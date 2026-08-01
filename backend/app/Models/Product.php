<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = [
        'handle',
        'title',
        'body_html',
        'vendor',
        'product_type',
        'tags',
        'published',
        'sku',
        'price',
        'compare_at_price',
        'requires_shipping',
        'taxable',
        'inventory_tracker',
        'inventory_qty',
        'inventory_policy',
        'fulfillment_service',
        'weight',
        'weight_unit',
        'image_src',
        'image_position',
        'image_alt_text',
        'shopify_product_id'
    ];

    protected $casts = [
        'published' => 'boolean',
        'requires_shipping' => 'boolean',
        'taxable' => 'boolean',
        'price' => 'decimal:2',
        'compare_at_price' => 'decimal:2',
        'weight' => 'decimal:2',
    ];

    public function importRecords()
    {
        return $this->hasMany(ImportRecord::class);
    }
}