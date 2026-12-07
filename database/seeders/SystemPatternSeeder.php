<?php

namespace Database\Seeders;

use App\Enums\GrainDirection;
use App\Models\Pattern;
use Illuminate\Database\Seeder;

class SystemPatternSeeder extends Seeder
{
    /**
     * Seed default CutPlan system pattern library entries idempotently.
     */
    public function run(): void
    {
        $patterns = [
            [
                'name' => 'Shirt Front Body',
                'description' => 'Standard tailored button-down front torso panel.',
                'width' => 52.00,
                'height' => 78.00,
                'area' => 3880.00,
                'grain_direction' => GrainDirection::Vertical,
                'polygon_data' => [
                    ['x' => 8, 'y' => 4],
                    ['x' => 26, 'y' => 4],
                    ['x' => 44, 'y' => 10],
                    ['x' => 52, 'y' => 30],
                    ['x' => 48, 'y' => 78],
                    ['x' => 0, 'y' => 76],
                    ['x' => 0, 'y' => 4],
                ],
            ],
            [
                'name' => 'Shirt Back Body',
                'description' => 'Standard shirt back panel with yoke allowance.',
                'width' => 56.00,
                'height' => 80.00,
                'area' => 4240.00,
                'grain_direction' => GrainDirection::Vertical,
                'polygon_data' => [
                    ['x' => 14, 'y' => 0],
                    ['x' => 42, 'y' => 0],
                    ['x' => 54, 'y' => 8],
                    ['x' => 56, 'y' => 32],
                    ['x' => 52, 'y' => 80],
                    ['x' => 4, 'y' => 80],
                    ['x' => 0, 'y' => 32],
                    ['x' => 2, 'y' => 8],
                ],
            ],
            [
                'name' => 'Shirt Tapered Sleeve',
                'description' => 'Set-in sleeve with eased sleeve cap curve.',
                'width' => 44.00,
                'height' => 68.00,
                'area' => 2350.00,
                'grain_direction' => GrainDirection::Vertical,
                'polygon_data' => [
                    ['x' => 16, 'y' => 0],
                    ['x' => 28, 'y' => 0],
                    ['x' => 44, 'y' => 24],
                    ['x' => 34, 'y' => 68],
                    ['x' => 10, 'y' => 68],
                    ['x' => 0, 'y' => 24],
                ],
            ],
            [
                'name' => 'Trousers Front Leg',
                'description' => 'Straight-cut front trouser leg panel.',
                'width' => 34.00,
                'height' => 104.00,
                'area' => 3180.00,
                'grain_direction' => GrainDirection::Vertical,
                'polygon_data' => [
                    ['x' => 4, 'y' => 0],
                    ['x' => 30, 'y' => 0],
                    ['x' => 34, 'y' => 28],
                    ['x' => 27, 'y' => 104],
                    ['x' => 5, 'y' => 104],
                    ['x' => 0, 'y' => 30],
                ],
            ],
            [
                'name' => 'Trousers Waistband',
                'description' => 'Structured contour waistband strip.',
                'width' => 88.00,
                'height' => 10.00,
                'area' => 880.00,
                'grain_direction' => GrainDirection::Horizontal,
                'polygon_data' => [
                    ['x' => 0, 'y' => 0],
                    ['x' => 88, 'y' => 0],
                    ['x' => 88, 'y' => 10],
                    ['x' => 0, 'y' => 10],
                ],
            ],
            [
                'name' => 'Hoodie Kangaroo Pocket',
                'description' => 'Front fleece pocket with angled hand openings.',
                'width' => 36.00,
                'height' => 24.00,
                'area' => 756.00,
                'grain_direction' => GrainDirection::Bidirectional,
                'polygon_data' => [
                    ['x' => 6, 'y' => 0],
                    ['x' => 30, 'y' => 0],
                    ['x' => 36, 'y' => 14],
                    ['x' => 34, 'y' => 24],
                    ['x' => 2, 'y' => 24],
                    ['x' => 0, 'y' => 14],
                ],
            ],
        ];

        foreach ($patterns as $patternData) {
            Pattern::query()->updateOrCreate(
                [
                    'name' => $patternData['name'],
                    'is_system' => true,
                    'user_id' => null,
                ],
                [
                    'description' => $patternData['description'],
                    'image_path' => null,
                    'polygon_data' => $patternData['polygon_data'],
                    'width' => $patternData['width'],
                    'height' => $patternData['height'],
                    'area' => $patternData['area'],
                    'grain_direction' => $patternData['grain_direction'],
                ],
            );
        }
    }
}
