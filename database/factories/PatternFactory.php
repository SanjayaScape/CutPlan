<?php

namespace Database\Factories;

use App\Enums\GrainDirection;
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
            'polygon_data' => [
                ['x' => 0, 'y' => 0],
                ['x' => $width, 'y' => 0],
                ['x' => $width, 'y' => $height],
                ['x' => 0, 'y' => $height],
            ],
            'width' => $width,
            'height' => $height,
            'area' => $width * $height,
            'grain_direction' => GrainDirection::Vertical,
            'is_system' => false,
        ];
    }

    public function system(): static
    {
        return $this->state(fn (array $attributes): array => [
            'user_id' => null,
            'is_system' => true,
        ]);
    }
}
