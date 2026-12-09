<?php

namespace Database\Factories;

use App\Enums\GrainDirection;
use App\Enums\PatternProcessingStatus;
use App\Models\Pattern;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Pattern>
 */
class PatternFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $width = 45.00;
        $height = 70.00;

        return [
            'user_id' => User::factory(),
            'name' => ucfirst(fake()->word()).' '.ucfirst(fake()->word()).' Panel',
            'description' => fake()->sentence(),
            'image_path' => null,
            'original_image_path' => null,
            'image_mime_type' => null,
            'image_size_bytes' => null,
            'image_width' => null,
            'image_height' => null,
            'original_polygon_data' => null,
            'polygon_data' => [
                ['x' => 0, 'y' => 0],
                ['x' => $width, 'y' => 0],
                ['x' => $width, 'y' => $height],
                ['x' => 0, 'y' => $height],
            ],
            'width' => $width,
            'height' => $height,
            'area' => $width * $height,
            'width_mm' => $width * 10,
            'height_mm' => $height * 10,
            'area_mm2' => ($width * 10) * ($height * 10),
            'scale_factor' => 10.0,
            'grain_direction' => GrainDirection::Vertical,
            'is_system' => false,
            'processing_status' => PatternProcessingStatus::Confirmed,
            'is_confirmed' => true,
            'confirmed_at' => now(),
            'copied_from_pattern_id' => null,
        ];
    }

    public function system(): static
    {
        return $this->state(fn (array $attributes): array => [
            'user_id' => null,
            'is_system' => true,
        ]);
    }

    public function unconfirmed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'original_image_path' => 'garment-patterns/test/sample.png',
            'image_mime_type' => 'image/png',
            'image_size_bytes' => 12400,
            'image_width' => 600,
            'image_height' => 800,
            'original_polygon_data' => [
                ['x' => 100, 'y' => 80],
                ['x' => 500, 'y' => 80],
                ['x' => 500, 'y' => 720],
                ['x' => 100, 'y' => 720],
            ],
            'polygon_data' => [
                ['x' => 100, 'y' => 80],
                ['x' => 500, 'y' => 80],
                ['x' => 500, 'y' => 720],
                ['x' => 100, 'y' => 720],
            ],
            'width' => 0,
            'height' => 0,
            'area' => 0,
            'width_mm' => null,
            'height_mm' => null,
            'area_mm2' => null,
            'scale_factor' => null,
            'processing_status' => PatternProcessingStatus::NeedsReview,
            'is_confirmed' => false,
            'confirmed_at' => null,
        ]);
    }
}
