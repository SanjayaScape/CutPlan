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
        Schema::create('pattern_bundle_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pattern_bundle_id')
                ->constrained('pattern_bundles')
                ->cascadeOnDelete();
            $table->foreignId('pattern_id')
                ->constrained('patterns')
                ->restrictOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamps();

            $table->unique(['pattern_bundle_id', 'pattern_id']);
            $table->index('pattern_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pattern_bundle_items');
    }
};
