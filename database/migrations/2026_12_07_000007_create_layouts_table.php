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
        Schema::create('layouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('optimization_job_id')
                ->constrained('optimization_jobs')
                ->restrictOnDelete();
            $table->string('name', 150);
            $table->decimal('utilization_percentage', 5, 2);
            $table->decimal('used_area', 14, 2);
            $table->decimal('waste_area', 14, 2);
            $table->json('layout_data');
            $table->string('status', 32)->default('draft');
            $table->timestamps();

            $table->index(['optimization_job_id', 'status']);
            $table->index('utilization_percentage');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('layouts');
    }
};
