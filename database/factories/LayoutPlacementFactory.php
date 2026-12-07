<?php

namespace Database\Factories;

use App\Models\Layout;
use App\Models\LayoutPlacement;
use App\Models\Pattern;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LayoutPlacement>
 */
class LayoutPlacementFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'layout_id' => Layout::factory(),
            'pattern_id' => Pattern::factory()->system(),
            'quantity' => 1,
            'position_x' => 12.50,
            'position_y' => 10.00,
            'rotation' => 0.00,
            'polygon_data' => [
                ['x' => 12.5, 'y' => 10.0],
                ['x' => 57.5, 'y' => 10.0],
                ['x' => 57.5, 'y' => 80.0],
                ['x' => 12.5, 'y' => 80.0],
            ],
        ];
    }
}
