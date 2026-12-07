<?php

namespace Database\Factories;

use App\Enums\FabricSourceType;
use App\Enums\FabricStatus;
use App\Enums\GrainDirection;
use App\Models\Fabric;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Fabric>
 */
class FabricFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $width = 150.00;
        $height = 240.00;

        return [
            'project_id' => Project::factory(),
            'name' => 'Washed Linen Roll',
            'source_type' => FabricSourceType::ManualPolygon,
            'image_path' => null,
            'width' => $width,
            'height' => $height,
            'area' => $width * $height,
            'polygon_data' => [
                ['x' => 0, 'y' => 0],
                ['x' => $width, 'y' => 0],
                ['x' => $width, 'y' => $height],
                ['x' => 0, 'y' => $height],
            ],
            'grain_direction' => GrainDirection::Vertical,
            'status' => FabricStatus::PendingReview,
        ];
    }

    public function photoUpload(string $imagePath = 'fabrics/sample-fabric.jpg'): static
    {
        return $this->state(fn (array $attributes): array => [
            'source_type' => FabricSourceType::PhotoUpload,
            'image_path' => $imagePath,
            'status' => FabricStatus::PendingReview,
            'polygon_data' => [
                ['x' => 12, 'y' => 8],
                ['x' => 138, 'y' => 4],
                ['x' => 145, 'y' => 195],
                ['x' => 64, 'y' => 210],
                ['x' => 5, 'y' => 176],
            ],
            'width' => null,
            'height' => null,
            'area' => 25517.50,
        ]);
    }

    public function confirmed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => FabricStatus::Confirmed,
        ]);
    }
}
