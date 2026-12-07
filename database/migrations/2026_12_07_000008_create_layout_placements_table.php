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
        Schema::create('layout_placements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('layout_id')
                ->constrained('layouts')
                ->restrictOnDelete();
            $table->foreignId('pattern_id')
                ->constrained('patterns')
                ->restrictOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('position_x', 10, 2);
            $table->decimal('position_y', 10, 2);
            $table->decimal('rotation', 6, 2)->default(0);
            $table->json('polygon_data');
            $table->timestamps();

            $table->index('layout_id');
            $table->index('pattern_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('layout_placements');
    }
};
