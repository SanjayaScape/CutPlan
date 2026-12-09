<?php

namespace Database\Factories;

use App\Enums\DetectionJobStatus;
use App\Models\Pattern;
use App\Models\PatternDetectionJob;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PatternDetectionJob>
 */
class PatternDetectionJobFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'pattern_id' => Pattern::factory(),
            'status' => DetectionJobStatus::Pending,
            'detection_method' => null,
            'detection_result' => null,
            'error_message' => null,
            'started_at' => null,
            'completed_at' => null,
        ];
    }
}
