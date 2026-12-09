<?php

namespace Database\Factories;

use App\Enums\GarmentModelStatus;
use App\Models\GarmentModel;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GarmentModel>
 */
class GarmentModelFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => ucfirst(fake()->word()).' '.fake()->randomElement(['Oxford Shirt', 'Work Jacket', 'Pleated Trouser', 'Raglan Hoodie']),
            'description' => fake()->sentence(),
            'category' => fake()->randomElement(['shirts', 'jackets', 'trousers', 'hoodies', 'custom']),
            'status' => GarmentModelStatus::Draft,
        ];
    }
}
