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
        Schema::create('patterns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->string('image_path', 500)->nullable();
            $table->json('polygon_data');
            $table->decimal('width', 10, 2);
            $table->decimal('height', 10, 2);
            $table->decimal('area', 14, 2);
            $table->string('grain_direction', 32)->nullable();
            $table->boolean('is_system')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'is_system']);
            $table->index('is_system');
            $table->index('name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('patterns');
    }
};
