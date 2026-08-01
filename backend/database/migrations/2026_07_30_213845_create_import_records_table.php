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
        Schema::create('import_records', function (Blueprint $table) {

            $table->id();

            $table->foreignId('upload_id')
                ->constrained('uploads')
                ->cascadeOnDelete();

            $table->foreignId('product_id')
            ->nullable()
            ->constrained('products')
            ->nullOnDelete();

            $table->unsignedInteger('row_number');

            $table->enum('status', [
                'pending',
                'processing',
                'successful',
                'failed'
            ])->default('pending');

            $table->text('error_message')->nullable();

            $table->timestamp('started_at')->nullable();

            $table->timestamp('completed_at')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('import_records');
    }
};
