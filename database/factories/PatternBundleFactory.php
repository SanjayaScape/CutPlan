<?php

namespace Database\Factories;

use App\Models\PatternBundle;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PatternBundle>
 */
class PatternBundleFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => ucfirst(fake()->word()).' '.ucfirst(fake()->word()).' Size Set',
            'description' => fake()->sentence(),
        ];
    }
}
