<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {

            $table->id();

            $table->string('handle')->index();
            $table->string('title');

            $table->longText('body_html')->nullable();

            $table->string('vendor')->nullable();
            $table->string('product_type')->nullable();
            $table->text('tags')->nullable();

            $table->boolean('published')->default(false);

            $table->string('sku')->index();

            $table->decimal('price', 10, 2);
            $table->decimal('compare_at_price', 10, 2)->nullable();

            $table->boolean('requires_shipping')->default(true);
            $table->boolean('taxable')->default(true);

            $table->string('inventory_tracker')->nullable();
            $table->unsignedInteger('inventory_qty')->default(0);
            $table->string('inventory_policy')->nullable();

            $table->string('fulfillment_service')->nullable();

            $table->decimal('weight', 8, 2)->nullable();
            $table->string('weight_unit')->nullable();

            $table->text('image_src')->nullable();
            $table->integer('image_position')->nullable();
            $table->string('image_alt_text')->nullable();

            $table->text('shopify_product_id')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
