<?php

namespace Database\Factories;

use App\Enums\LayoutStatus;
use App\Models\Layout;
use App\Models\OptimizationJob;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Layout>
 */
class LayoutFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'optimization_job_id' => OptimizationJob::factory()->completed(),
            'name' => 'Layout Alternative #1',
            'utilization_percentage' => 84.50,
            'used_area' => 30420.00,
            'waste_area' => 5580.00,
            'layout_data' => [
                'unit' => 'cm',
                'bounding_length_used' => 205.4,
            ],
            'status' => LayoutStatus::Ready,
        ];
    }

    public function selected(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => LayoutStatus::Selected,
        ]);
    }
}
