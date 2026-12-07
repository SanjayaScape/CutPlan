<?php

namespace Database\Factories;

use App\Models\Pattern;
use App\Models\PatternBundle;
use App\Models\PatternBundleItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PatternBundleItem>
 */
class PatternBundleItemFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'pattern_bundle_id' => PatternBundle::factory(),
            'pattern_id' => Pattern::factory()->system(),
            'quantity' => fake()->numberBetween(1, 4),
        ];
    }
}
