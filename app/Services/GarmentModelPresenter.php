<?php

namespace App\Services;

use App\Enums\PatternProcessingStatus;
use App\Models\GarmentModel;
use App\Models\GarmentModelPattern;
use App\Models\Pattern;
use App\Models\PatternDetectionJob;
use App\Models\User;
use App\Support\PolygonGeometry;
use InvalidArgumentException;

class GarmentModelPresenter
{
    private const DEFAULT_PREVIEW_PATH = 'M8 6 L16 4 L22 9 L28 4 L36 6 L40 18 L34 20 L34 42 L10 42 L10 20 L4 18 Z';

    /**
     * Format a GarmentModel summary card payload for the list page.
     *
     * @return array{
     *     id: int,
     *     name: string,
     *     description: string|null,
     *     category: string|null,
     *     status: string,
     *     pattern_count: int,
     *     confirmed_pattern_count: int,
     *     processing_pattern_count: int,
     *     failed_pattern_count: int,
     *     total_piece_quantity: int,
     *     is_ready_for_optimization: bool,
     *     preview_paths: list<string>,
     *     created_at: string|null,
     *     updated_at: string|null,
     *     created_label: string,
     *     updated_label: string
     * }
     */
    public function presentModelSummary(GarmentModel $garmentModel): array
    {
        $patterns = $garmentModel->relationLoaded('patterns')
            ? $garmentModel->patterns
            : $garmentModel->patterns()->get();

        $patternCount = $patterns->count();
        $confirmedCount = 0;
        $processingCount = 0;
        $failedCount = 0;
        $totalPieces = 0;
        $previewPaths = [];

        foreach ($patterns as $pattern) {
            if ($pattern->isReadyForOptimization()) {
                $confirmedCount++;
            }

            if (in_array($pattern->processing_status, [
                PatternProcessingStatus::Uploaded,
                PatternProcessingStatus::Queued,
                PatternProcessingStatus::Processing,
            ], true)) {
                $processingCount++;
            }

            if ($pattern->processing_status === PatternProcessingStatus::Failed) {
                $failedCount++;
            }

            /** @var GarmentModelPattern|null $pivot */
            $pivot = $pattern->getRelationValue('pivot') instanceof GarmentModelPattern
                ? $pattern->getRelationValue('pivot')
                : null;
            $totalPieces += $pivot !== null ? $pivot->quantity : 1;

            if (count($previewPaths) < 3 && is_array($pattern->polygon_data) && count($pattern->polygon_data) >= 3) {
                $previewPaths[] = $this->polygonToPreviewSvgPath($pattern->polygon_data);
            }
        }

        if ($previewPaths === []) {
            $previewPaths[] = self::DEFAULT_PREVIEW_PATH;
        }

        $isReady = $patternCount > 0 && $confirmedCount === $patternCount;

        return [
            'id' => $garmentModel->id,
            'name' => $garmentModel->name,
            'description' => $garmentModel->description,
            'category' => $garmentModel->category,
            'status' => $garmentModel->status->value,
            'pattern_count' => $patternCount,
            'confirmed_pattern_count' => $confirmedCount,
            'processing_pattern_count' => $processingCount,
            'failed_pattern_count' => $failedCount,
            'total_piece_quantity' => $totalPieces,
            'is_ready_for_optimization' => $isReady && $garmentModel->status->value === 'ready',
            'preview_paths' => $previewPaths,
            'created_at' => $garmentModel->created_at?->toIso8601String(),
            'updated_at' => $garmentModel->updated_at?->toIso8601String(),
            'created_label' => $garmentModel->created_at?->format('d M Y') ?? 'Baru dibuat',
            'updated_label' => $garmentModel->updated_at?->diffForHumans() ?? 'Baru saja',
        ];
    }

    /**
     * Format full GarmentModel detail including its pattern collection.
     *
     * @return array{
     *     model: array<string, mixed>,
     *     patterns: list<array<string, mixed>>,
     *     has_active_jobs: bool
     * }
     */
    public function presentModelDetail(GarmentModel $garmentModel): array
    {
        $garmentModel->loadMissing(['patterns.latestDetectionJob']);

        $patternItems = [];
        $hasActiveJobs = false;

        foreach ($garmentModel->patterns as $pattern) {
            /** @var GarmentModelPattern|null $pivot */
            $pivot = $pattern->getRelationValue('pivot') instanceof GarmentModelPattern
                ? $pattern->getRelationValue('pivot')
                : null;

            $formatted = $this->presentPattern($pattern, $pivot);
            if ($formatted['is_processing']) {
                $hasActiveJobs = true;
            }
            $patternItems[] = $formatted;
        }

        return [
            'model' => $this->presentModelSummary($garmentModel),
            'patterns' => $patternItems,
            'has_active_jobs' => $hasActiveJobs,
        ];
    }

    /**
     * Format a single Pattern for collection cards and the interactive correction workspace.
     *
     * Never exposes internal filesystem paths to the frontend.
     *
     * @return array<string, mixed>
     */
    public function presentPattern(Pattern $pattern, ?GarmentModelPattern $pivot = null): array
    {
        $polygon = is_array($pattern->polygon_data) ? $pattern->polygon_data : null;
        $originalPolygon = is_array($pattern->original_polygon_data) ? $pattern->original_polygon_data : null;

        $pixelBounds = null;
        $pixelArea = null;
        if ($polygon !== null && count($polygon) >= 3) {
            try {
                $validated = PolygonGeometry::validate($polygon);
                $pixelBounds = PolygonGeometry::calculateBounds($validated);
                $pixelArea = PolygonGeometry::calculateArea($validated);
            } catch (InvalidArgumentException) {
                $pixelBounds = null;
                $pixelArea = null;
            }
        }

        $latestJob = $pattern->relationLoaded('latestDetectionJob')
            ? $pattern->latestDetectionJob
            : $pattern->latestDetectionJob()->first();

        $hasImage = $pattern->original_image_path !== null && trim($pattern->original_image_path) !== '';
        $imageUrl = $hasImage
            ? route('garment-patterns.image', ['pattern' => $pattern->id], false)
            : null;

        $isProcessing = in_array($pattern->processing_status, [
            PatternProcessingStatus::Uploaded,
            PatternProcessingStatus::Queued,
            PatternProcessingStatus::Processing,
        ], true);

        $isCalibrated = is_numeric($pattern->width_mm)
            && (float) $pattern->width_mm > 0.0
            && is_numeric($pattern->height_mm)
            && (float) $pattern->height_mm > 0.0
            && is_numeric($pattern->area_mm2)
            && (float) $pattern->area_mm2 > 0.0
            && is_numeric($pattern->scale_factor)
            && (float) $pattern->scale_factor > 0.0;

        return [
            'id' => $pattern->id,
            'name' => $pattern->name,
            'description' => $pattern->description,
            'has_image' => $hasImage,
            'image_url' => $imageUrl,
            'image_mime_type' => $pattern->image_mime_type,
            'image_size_bytes' => $pattern->image_size_bytes,
            'image_width' => $pattern->image_width,
            'image_height' => $pattern->image_height,
            'original_polygon_data' => $originalPolygon,
            'polygon_data' => $polygon,
            'preview_svg_path' => $polygon !== null && count($polygon) >= 3
                ? $this->polygonToPreviewSvgPath($polygon)
                : self::DEFAULT_PREVIEW_PATH,
            'pixel_bounding_box' => $pixelBounds,
            'pixel_area' => $pixelArea,
            'width_mm' => $pattern->width_mm !== null ? (float) $pattern->width_mm : null,
            'height_mm' => $pattern->height_mm !== null ? (float) $pattern->height_mm : null,
            'area_mm2' => $pattern->area_mm2 !== null ? (float) $pattern->area_mm2 : null,
            'scale_factor' => $pattern->scale_factor !== null ? (float) $pattern->scale_factor : null,
            'is_calibrated' => $isCalibrated,
            'processing_status' => $pattern->processing_status->value,
            'is_processing' => $isProcessing,
            'is_confirmed' => (bool) $pattern->is_confirmed,
            'is_ready_for_optimization' => $pattern->isReadyForOptimization(),
            'confirmed_at' => $pattern->confirmed_at?->toIso8601String(),
            'copied_from_pattern_id' => $pattern->copied_from_pattern_id,
            'quantity' => $pivot !== null ? $pivot->quantity : 1,
            'rotation_rules' => $pivot !== null
                ? $pivot->rotation_rules
                : GarmentModelPattern::defaultRotationRules(),
            'grain_direction' => $pivot !== null
                ? $pivot->grain_direction
                : $pattern->grain_direction?->value,
            'latest_detection_job' => $latestJob !== null ? $this->presentDetectionJob($latestJob) : null,
        ];
    }

    /**
     * List user-owned patterns available to copy into a target GarmentModel.
     *
     * @return list<array{
     *     id: int,
     *     name: string,
     *     source_model_names: list<string>,
     *     width_mm: float|null,
     *     height_mm: float|null,
     *     area_mm2: float|null,
     *     is_confirmed: bool,
     *     processing_status: string,
     *     preview_svg_path: string,
     *     image_url: string|null
     * }>
     */
    public function presentReusablePatterns(User $user): array
    {
        $patterns = Pattern::query()
            ->where('user_id', $user->id)
            ->where('is_system', false)
            ->whereNotNull('polygon_data')
            ->with(['garmentModels:id,name'])
            ->latest('updated_at')
            ->limit(60)
            ->get();

        $items = [];
        foreach ($patterns as $pattern) {
            if (! is_array($pattern->polygon_data) || count($pattern->polygon_data) < 3) {
                continue;
            }

            $modelNames = [];
            foreach ($pattern->garmentModels as $gm) {
                $modelNames[] = $gm->name;
            }

            $hasImage = $pattern->original_image_path !== null && trim($pattern->original_image_path) !== '';

            $items[] = [
                'id' => $pattern->id,
                'name' => $pattern->name,
                'source_model_names' => $modelNames,
                'width_mm' => $pattern->width_mm !== null ? (float) $pattern->width_mm : null,
                'height_mm' => $pattern->height_mm !== null ? (float) $pattern->height_mm : null,
                'area_mm2' => $pattern->area_mm2 !== null ? (float) $pattern->area_mm2 : null,
                'is_confirmed' => (bool) $pattern->is_confirmed,
                'processing_status' => $pattern->processing_status->value,
                'preview_svg_path' => $this->polygonToPreviewSvgPath($pattern->polygon_data),
                'image_url' => $hasImage
                    ? route('garment-patterns.image', ['pattern' => $pattern->id], false)
                    : null,
            ];
        }

        return $items;
    }

    /**
     * @return array{
     *     id: int,
     *     status: string,
     *     detection_method: string|null,
     *     error_message: string|null,
     *     ambiguous_candidates: bool,
     *     perspective_warning: bool,
     *     candidate_polygons: list<list<array{x: float, y: float}>>,
     *     message: string|null,
     *     started_at: string|null,
     *     completed_at: string|null
     * }
     */
    public function presentDetectionJob(PatternDetectionJob $job): array
    {
        $result = is_array($job->detection_result) ? $job->detection_result : [];
        $candidates = [];

        if (isset($result['candidate_polygons']) && is_array($result['candidate_polygons'])) {
            foreach ($result['candidate_polygons'] as $cand) {
                if (is_array($cand)) {
                    $pts = [];
                    foreach ($cand as $pt) {
                        if (is_array($pt) && isset($pt['x'], $pt['y']) && is_numeric($pt['x']) && is_numeric($pt['y'])) {
                            $pts[] = ['x' => (float) $pt['x'], 'y' => (float) $pt['y']];
                        }
                    }
                    if (count($pts) >= 3) {
                        $candidates[] = $pts;
                    }
                }
            }
        }

        return [
            'id' => $job->id,
            'status' => $job->status->value,
            'detection_method' => $job->detection_method,
            'error_message' => $job->error_message,
            'ambiguous_candidates' => (bool) ($result['ambiguous_candidates'] ?? false),
            'perspective_warning' => (bool) ($result['perspective_warning'] ?? false),
            'candidate_polygons' => $candidates,
            'message' => isset($result['message']) && is_string($result['message']) ? $result['message'] : null,
            'started_at' => $job->started_at?->toIso8601String(),
            'completed_at' => $job->completed_at?->toIso8601String(),
        ];
    }

    /**
     * @param  list<array{x: float|int, y: float|int}>  $polygon
     */
    private function polygonToPreviewSvgPath(array $polygon): string
    {
        if (count($polygon) < 3) {
            return self::DEFAULT_PREVIEW_PATH;
        }

        $xs = [];
        $ys = [];
        foreach ($polygon as $pt) {
            $xs[] = (float) $pt['x'];
            $ys[] = (float) $pt['y'];
        }

        $minX = min($xs);
        $maxX = max($xs);
        $minY = min($ys);
        $maxY = max($ys);

        $spanX = max(1.0, $maxX - $minX);
        $spanY = max(1.0, $maxY - $minY);
        $scale = 32.0 / max($spanX, $spanY);

        $offsetX = (44.0 - ($spanX * $scale)) / 2.0;
        $offsetY = (44.0 - ($spanY * $scale)) / 2.0;

        $segments = [];
        foreach ($polygon as $idx => $pt) {
            $sx = round($offsetX + (((float) $pt['x'] - $minX) * $scale), 1);
            $sy = round($offsetY + (((float) $pt['y'] - $minY) * $scale), 1);
            $segments[] = ($idx === 0 ? 'M ' : 'L ').$sx.' '.$sy;
        }

        return implode(' ', $segments).' Z';
    }
}
