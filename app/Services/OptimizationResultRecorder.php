<?php

namespace App\Services;

use App\Enums\LayoutStatus;
use App\Enums\OptimizationJobStatus;
use App\Enums\PatternProcessingStatus;
use App\Models\Layout;
use App\Models\LayoutPlacement;
use App\Models\OptimizationJob;
use App\Models\Pattern;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class OptimizationResultRecorder
{
    /**
     * Persist one or more generated layouts and their pattern placements atomically.
     *
     * @param  list<array{
     *     name: string,
     *     utilization_percentage: float|int|string,
     *     used_area: float|int|string,
     *     waste_area: float|int|string,
     *     layout_data: array<string, mixed>,
     *     status?: LayoutStatus,
     *     placements: list<array{
     *         pattern_id: int,
     *         quantity: int,
     *         position_x: float|int|string,
     *         position_y: float|int|string,
     *         rotation?: float|int|string,
     *         polygon_data: array<int, mixed>
     *     }>
     * }>  $layoutPayloads
     * @return Collection<int, Layout>
     */
    public function record(OptimizationJob $job, array $layoutPayloads): Collection
    {
        if ($layoutPayloads === []) {
            throw new InvalidArgumentException(
                'At least one layout result is required to record optimization output.',
            );
        }

        return DB::transaction(function () use ($job, $layoutPayloads): Collection {
            $owner = $job->project->user;
            $createdLayouts = new Collection;

            foreach ($layoutPayloads as $layoutPayload) {
                $layout = Layout::query()->create([
                    'optimization_job_id' => $job->id,
                    'name' => $layoutPayload['name'],
                    'utilization_percentage' => $layoutPayload['utilization_percentage'],
                    'used_area' => $layoutPayload['used_area'],
                    'waste_area' => $layoutPayload['waste_area'],
                    'layout_data' => $layoutPayload['layout_data'],
                    'status' => $layoutPayload['status'] ?? LayoutStatus::Ready,
                ]);

                foreach ($layoutPayload['placements'] as $placementPayload) {
                    $pattern = Pattern::query()->findOrFail($placementPayload['pattern_id']);

                    if (! $pattern->isAccessibleBy($owner)) {
                        throw new InvalidArgumentException(
                            "Pattern #{$pattern->id} is not accessible by the project owner.",
                        );
                    }

                    if (
                        $pattern->processing_status === PatternProcessingStatus::Failed
                        || ! $pattern->is_confirmed
                    ) {
                        throw new InvalidArgumentException(
                            "Pattern #{$pattern->id} must be confirmed and valid before being used in optimization.",
                        );
                    }

                    LayoutPlacement::query()->create([
                        'layout_id' => $layout->id,
                        'pattern_id' => $pattern->id,
                        'quantity' => $placementPayload['quantity'],
                        'position_x' => $placementPayload['position_x'],
                        'position_y' => $placementPayload['position_y'],
                        'rotation' => $placementPayload['rotation'] ?? 0,
                        'polygon_data' => $placementPayload['polygon_data'],
                    ]);
                }

                $createdLayouts->push($layout->load('placements'));
            }

            $job->update([
                'status' => OptimizationJobStatus::Completed,
                'completed_at' => now(),
                'error_message' => null,
            ]);

            return $createdLayouts;
        });
    }
}
