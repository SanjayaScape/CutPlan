<?php

namespace Database\Factories;

use App\Models\GarmentModel;
use App\Models\GarmentModelPattern;
use App\Models\Pattern;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GarmentModelPattern>
 */
class GarmentModelPatternFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $owner = User::factory();

        return [
            'garment_model_id' => GarmentModel::factory()->for($owner),
            'pattern_id' => Pattern::factory()->for($owner),
            'quantity' => 1,
            'rotation_rules' => GarmentModelPattern::defaultRotationRules(),
            'grain_direction' => 'vertical',
        ];
    }
}
