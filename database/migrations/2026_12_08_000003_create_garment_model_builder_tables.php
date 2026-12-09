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
        Schema::table('patterns', function (Blueprint $table) {
            $table->json('polygon_data')->nullable()->change();
            $table->string('original_image_path', 500)->nullable()->after('image_path');
            $table->string('image_mime_type', 64)->nullable()->after('original_image_path');
            $table->unsignedBigInteger('image_size_bytes')->nullable()->after('image_mime_type');
            $table->unsignedInteger('image_width')->nullable()->after('image_size_bytes');
            $table->unsignedInteger('image_height')->nullable()->after('image_width');
            $table->json('original_polygon_data')->nullable()->after('image_height');
            $table->decimal('width_mm', 12, 2)->nullable()->after('area');
            $table->decimal('height_mm', 12, 2)->nullable()->after('width_mm');
            $table->decimal('area_mm2', 16, 2)->nullable()->after('height_mm');
            $table->decimal('scale_factor', 12, 6)->nullable()->after('area_mm2');
            $table->string('processing_status', 32)->default('confirmed')->after('scale_factor');
            $table->boolean('is_confirmed')->default(true)->after('processing_status');
            $table->timestamp('confirmed_at')->nullable()->after('is_confirmed');
            $table->foreignId('copied_from_pattern_id')
                ->nullable()
                ->after('confirmed_at')
                ->constrained('patterns')
                ->nullOnDelete();

            $table->index(['user_id', 'processing_status']);
        });

        Schema::create('garment_models', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->restrictOnDelete();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->string('category', 64)->nullable();
            $table->string('status', 32)->default('draft');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'deleted_at']);
        });

        Schema::create('garment_model_patterns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('garment_model_id')
                ->constrained('garment_models')
                ->cascadeOnDelete();
            $table->foreignId('pattern_id')
                ->constrained('patterns')
                ->restrictOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->json('rotation_rules');
            $table->string('grain_direction', 64)->nullable();
            $table->timestamps();

            $table->unique(['garment_model_id', 'pattern_id']);
            $table->index('pattern_id');
        });

        Schema::create('pattern_detection_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pattern_id')
                ->constrained('patterns')
                ->cascadeOnDelete();
            $table->string('status', 32)->default('pending');
            $table->string('detection_method', 64)->nullable();
            $table->json('detection_result')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['pattern_id', 'status']);
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pattern_detection_jobs');
        Schema::dropIfExists('garment_model_patterns');
        Schema::dropIfExists('garment_models');

        Schema::table('patterns', function (Blueprint $table) {
            $table->dropForeign(['copied_from_pattern_id']);
            $table->dropIndex(['user_id', 'processing_status']);
            $table->dropColumn([
                'original_image_path',
                'image_mime_type',
                'image_size_bytes',
                'image_width',
                'image_height',
                'original_polygon_data',
                'width_mm',
                'height_mm',
                'area_mm2',
                'scale_factor',
                'processing_status',
                'is_confirmed',
                'confirmed_at',
                'copied_from_pattern_id',
            ]);
        });
    }
};
