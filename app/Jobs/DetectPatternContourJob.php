<?php

namespace App\Jobs;

use App\Enums\DetectionJobStatus;
use App\Enums\GarmentModelStatus;
use App\Enums\PatternProcessingStatus;
use App\Models\Pattern;
use App\Models\PatternDetectionJob;
use App\Services\PatternProcessing\OpenCvContourService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class DetectPatternContourJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 2;

    public int $timeout = 60;

    public int $backoff = 3;

    public function __construct(
        public readonly int $patternId,
        public readonly int $detectionJobId,
    ) {
        $queueName = config('pattern_processing.queue', 'default');
        if (is_string($queueName) && $queueName !== '') {
            $this->onQueue($queueName);
        }
    }

    public function handle(OpenCvContourService $contourService): void
    {
        $pattern = Pattern::query()->find($this->patternId);
        $detectionJob = PatternDetectionJob::query()->find($this->detectionJobId);

        if ($pattern === null || $detectionJob === null) {
            return;
        }

        $pattern->update([
            'processing_status' => PatternProcessingStatus::Processing,
            'is_confirmed' => false,
            'confirmed_at' => null,
        ]);

        $detectionJob->update([
            'status' => DetectionJobStatus::Processing,
            'started_at' => now(),
            'error_message' => null,
        ]);

        try {
            $imagePath = $pattern->original_image_path;
            if ($imagePath === null || trim($imagePath) === '') {
                $this->recordFailure($pattern, $detectionJob, 'Pattern has no stored image file to process.');

                return;
            }

            $result = $contourService->detectFromStoragePath($imagePath);

            DB::transaction(function () use ($pattern, $detectionJob, $result): void {
                if ($result['status'] === 'needs_review' && $result['polygon'] !== null) {
                    $pattern->update([
                        'image_width' => $result['image_width'],
                        'image_height' => $result['image_height'],
                        'original_polygon_data' => $result['polygon'],
                        'polygon_data' => $result['polygon'],
                        'processing_status' => PatternProcessingStatus::NeedsReview,
                        'is_confirmed' => false,
                        'confirmed_at' => null,
                    ]);
                } else {
                    $pattern->update([
                        'image_width' => $result['image_width'],
                        'image_height' => $result['image_height'],
                        'original_polygon_data' => null,
                        'polygon_data' => null,
                        'processing_status' => PatternProcessingStatus::NeedsManualDrawing,
                        'is_confirmed' => false,
                        'confirmed_at' => null,
                    ]);
                }

                $detectionJob->update([
                    'status' => DetectionJobStatus::Completed,
                    'detection_method' => $result['detection_method'],
                    'detection_result' => $result,
                    'error_message' => null,
                    'completed_at' => now(),
                ]);

                $this->demoteLinkedGarmentModelsToDraft($pattern);
            });
        } catch (Throwable $exception) {
            Log::warning('DetectPatternContourJob encountered an error', [
                'pattern_id' => $pattern->id,
                'detection_job_id' => $detectionJob->id,
                'error' => $exception->getMessage(),
            ]);

            $this->recordFailure($pattern, $detectionJob, $exception->getMessage());
        }
    }

    public function failed(?Throwable $exception): void
    {
        $pattern = Pattern::query()->find($this->patternId);
        $detectionJob = PatternDetectionJob::query()->find($this->detectionJobId);

        if ($pattern === null || $detectionJob === null) {
            return;
        }

        $this->recordFailure(
            $pattern,
            $detectionJob,
            $exception?->getMessage() ?? 'Background contour detection timed out or exceeded maximum retries.',
        );
    }

    private function recordFailure(Pattern $pattern, PatternDetectionJob $detectionJob, string $reason): void
    {
        $safeMessage = mb_substr(trim($reason) !== '' ? trim($reason) : 'Contour detection failed.', 0, 500);

        DB::transaction(function () use ($pattern, $detectionJob, $safeMessage): void {
            $pattern->update([
                'processing_status' => PatternProcessingStatus::Failed,
                'is_confirmed' => false,
                'confirmed_at' => null,
            ]);

            $detectionJob->update([
                'status' => DetectionJobStatus::Failed,
                'error_message' => $safeMessage,
                'completed_at' => now(),
            ]);

            $this->demoteLinkedGarmentModelsToDraft($pattern);
        });
    }

    private function demoteLinkedGarmentModelsToDraft(Pattern $pattern): void
    {
        $models = $pattern->garmentModels()->get();
        foreach ($models as $garmentModel) {
            if ($garmentModel->status !== GarmentModelStatus::Draft) {
                $garmentModel->update(['status' => GarmentModelStatus::Draft]);
            }
        }
    }
}
