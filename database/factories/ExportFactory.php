<?php

namespace Database\Factories;

use App\Enums\ExportFormat;
use App\Enums\ExportStatus;
use App\Models\Export;
use App\Models\Layout;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Export>
 */
class ExportFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'layout_id' => Layout::factory(),
            'user_id' => function (array $attributes): int {
                /** @var Layout $layout */
                $layout = Layout::query()
                    ->with('optimizationJob.project')
                    ->findOrFail($attributes['layout_id']);

                return $layout->optimizationJob->project->user_id;
            },
            'format' => ExportFormat::Svg,
            'file_path' => 'exports/layout-1.svg',
            'status' => ExportStatus::Completed,
        ];
    }
}
