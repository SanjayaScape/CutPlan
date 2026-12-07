<?php

namespace Database\Factories;

use App\Enums\OptimizationJobStatus;
use App\Models\Fabric;
use App\Models\OptimizationJob;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OptimizationJob>
 */
class OptimizationJobFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'fabric_id' => function (array $attributes): int {
                return Fabric::factory()->confirmed()->create([
                    'project_id' => $attributes['project_id'],
                ])->id;
            },
            'status' => OptimizationJobStatus::Pending,
            'algorithm' => 'nfp_bottom_left_fill',
            'configuration' => [
                'min_spacing_cm' => 1.5,
                'edge_margin_cm' => 2.0,
                'allow_rotation' => true,
                'rotation_step_deg' => 90,
            ],
            'started_at' => null,
            'completed_at' => null,
            'error_message' => null,
        ];
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => OptimizationJobStatus::Completed,
            'started_at' => now()->subSeconds(18),
            'completed_at' => now(),
        ]);
    }

    public function failed(string $reason = 'Insufficient fabric area'): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => OptimizationJobStatus::Failed,
            'started_at' => now()->subSeconds(5),
            'completed_at' => now(),
            'error_message' => $reason,
        ]);
    }
}
