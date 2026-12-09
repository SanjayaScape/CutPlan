<?php

namespace App\Services;

use App\Enums\DetectionJobStatus;
use App\Enums\GarmentModelStatus;
use App\Enums\GrainDirection;
use App\Enums\PatternProcessingStatus;
use App\Jobs\DetectPatternContourJob;
use App\Models\GarmentModel;
use App\Models\GarmentModelPattern;
use App\Models\Pattern;
use App\Models\PatternDetectionJob;
use App\Models\User;
use App\Support\PolygonGeometry;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;
use Throwable;

class GarmentModelService
{
    /**
     * @param  array{name: string, description?: string|null, category?: string|null}  $data
     */
    public function createModel(User $user, array $data): GarmentModel
    {
        return GarmentModel::query()->create([
            'user_id' => $user->id,
            'name' => trim($data['name']),
            'description' => isset($data['description']) && trim((string) $data['description']) !== ''
                ? trim((string) $data['description'])
                : null,
            'category' => isset($data['category']) && trim((string) $data['category']) !== ''
                ? strtolower(trim((string) $data['category']))
                : null,
            'status' => GarmentModelStatus::Draft,
        ]);
    }

    /**
     * @param  array{name: string, description?: string|null, category?: string|null}  $data
     */
    public function updateModel(GarmentModel $garmentModel, array $data): GarmentModel
    {
        $garmentModel->update([
            'name' => trim($data['name']),
            'description' => isset($data['description']) && trim((string) $data['description']) !== ''
                ? trim((string) $data['description'])
                : null,
            'category' => isset($data['category']) && trim((string) $data['category']) !== ''
                ? strtolower(trim((string) $data['category']))
                : null,
        ]);

        return $this->syncReadinessStatus($garmentModel);
    }

    public function deleteModel(GarmentModel $garmentModel): void
    {
        DB::transaction(function () use ($garmentModel): void {
            $garmentModel->delete();
        });
    }

    /**
     * Upload multiple pattern images independently so a single bad file does not cancel sibling uploads.
     *
     * @param  array<int, mixed>  $files
     * @return array{
     *     uploaded: list<Pattern>,
     *     failures: list<array{filename: string, error: string}>
     * }
     */
    public function uploadPatterns(User $user, GarmentModel $garmentModel, array $files): array
    {
        if (! $garmentModel->isOwnedBy($user)) {
            throw new InvalidArgumentException('Cannot upload patterns into a garment model owned by another user.');
        }

        $diskName = (string) config('pattern_processing.storage_disk', 'local');
        $baseDir = trim((string) config('pattern_processing.storage_directory', 'garment-patterns'), '/');
        $maxBytes = max(1024, ((int) config('pattern_processing.max_upload_kb', 10240)) * 1024);

        $uploaded = [];
        $failures = [];

        foreach ($files as $index => $file) {
            if (! $file instanceof UploadedFile) {
                $failures[] = [
                    'filename' => "file-{$index}",
                    'error' => 'Invalid file upload payload.',
                ];

                continue;
            }

            $originalClientName = $file->getClientOriginalName() ?: "pattern-{$index}";

            $validationError = $this->validateSingleImageUpload($file, $maxBytes);
            if ($validationError !== null) {
                $failures[] = [
                    'filename' => $originalClientName,
                    'error' => $validationError,
                ];

                continue;
            }

            $realTempPath = $file->getRealPath();
            $imageInfo = is_string($realTempPath) && $realTempPath !== ''
                ? @getimagesize($realTempPath)
                : false;

            if ($imageInfo === false) {
                $failures[] = [
                    'filename' => $originalClientName,
                    'error' => 'File signature is not a valid PNG or JPEG image.',
                ];

                continue;
            }

            [$rawWidth, $rawHeight, $imageType] = $imageInfo;
            if (! in_array($imageType, [IMAGETYPE_PNG, IMAGETYPE_JPEG], true)) {
                $failures[] = [
                    'filename' => $originalClientName,
                    'error' => 'Only PNG, JPG, and JPEG images are supported.',
                ];

                continue;
            }

            $extension = $imageType === IMAGETYPE_PNG ? 'png' : 'jpg';
            $mimeType = $imageType === IMAGETYPE_PNG ? 'image/png' : 'image/jpeg';
            $fileSize = (int) ($file->getSize() ?: 0);

            $storageDir = "{$baseDir}/{$user->id}";
            $storageFilename = Str::uuid()->toString().'.'.$extension;

            try {
                $storedPath = $file->storeAs($storageDir, $storageFilename, $diskName);
                if (! is_string($storedPath) || $storedPath === '') {
                    throw new RuntimeException('Failed to store pattern image to private storage.');
                }

                $derivedName = $this->derivePatternNameFromFilename($originalClientName);

                [$pattern, $detectionJob] = DB::transaction(function () use (
                    $user,
                    $garmentModel,
                    $derivedName,
                    $storedPath,
                    $mimeType,
                    $fileSize,
                    $rawWidth,
                    $rawHeight
                ): array {
                    $pattern = Pattern::query()->create([
                        'user_id' => $user->id,
                        'name' => $derivedName,
                        'description' => null,
                        'image_path' => null,
                        'original_image_path' => $storedPath,
                        'image_mime_type' => $mimeType,
                        'image_size_bytes' => $fileSize,
                        'image_width' => (int) $rawWidth,
                        'image_height' => (int) $rawHeight,
                        'original_polygon_data' => null,
                        'polygon_data' => null,
                        'width' => 0,
                        'height' => 0,
                        'area' => 0,
                        'width_mm' => null,
                        'height_mm' => null,
                        'area_mm2' => null,
                        'scale_factor' => null,
                        'grain_direction' => null,
                        'is_system' => false,
                        'processing_status' => PatternProcessingStatus::Queued,
                        'is_confirmed' => false,
                        'confirmed_at' => null,
                    ]);

                    GarmentModelPattern::query()->create([
                        'garment_model_id' => $garmentModel->id,
                        'pattern_id' => $pattern->id,
                        'quantity' => 1,
                        'rotation_rules' => GarmentModelPattern::defaultRotationRules(),
                        'grain_direction' => null,
                    ]);

                    $detectionJob = PatternDetectionJob::query()->create([
                        'pattern_id' => $pattern->id,
                        'status' => DetectionJobStatus::Pending,
                    ]);

                    if ($garmentModel->status !== GarmentModelStatus::Draft) {
                        $garmentModel->update(['status' => GarmentModelStatus::Draft]);
                    }

                    return [$pattern, $detectionJob];
                });

                DetectPatternContourJob::dispatch($pattern->id, $detectionJob->id);
                $uploaded[] = $pattern->fresh() ?? $pattern;
            } catch (Throwable $exception) {
                $failures[] = [
                    'filename' => $originalClientName,
                    'error' => 'Failed to save pattern upload: '.$exception->getMessage(),
                ];
            }
        }

        return [
            'uploaded' => $uploaded,
            'failures' => $failures,
        ];
    }

    public function retryDetection(Pattern $pattern): PatternDetectionJob
    {
        if ($pattern->original_image_path === null || trim($pattern->original_image_path) === '') {
            throw new InvalidArgumentException('Pattern has no uploaded image available for contour detection retry.');
        }

        $detectionJob = DB::transaction(function () use ($pattern): PatternDetectionJob {
            $pattern->update([
                'processing_status' => PatternProcessingStatus::Queued,
                'is_confirmed' => false,
                'confirmed_at' => null,
            ]);

            $job = PatternDetectionJob::query()->create([
                'pattern_id' => $pattern->id,
                'status' => DetectionJobStatus::Pending,
            ]);

            $this->syncParentModelsReadiness($pattern);

            return $job;
        });

        DetectPatternContourJob::dispatch($pattern->id, $detectionJob->id);

        return $detectionJob;
    }

    /**
     * Save user-edited polygon coordinates in original image pixel space without mutating original_polygon_data.
     *
     * @param  array<int, mixed>  $points
     */
    public function updatePolygon(Pattern $pattern, array $points): Pattern
    {
        $validated = PolygonGeometry::validate($points);

        if ($pattern->image_width !== null && $pattern->image_height !== null) {
            foreach ($validated as $idx => $pt) {
                if (
                    $pt['x'] < 0.0
                    || $pt['y'] < 0.0
                    || $pt['x'] > ((float) $pattern->image_width + 0.5)
                    || $pt['y'] > ((float) $pattern->image_height + 0.5)
                ) {
                    throw new InvalidArgumentException(
                        "Polygon vertex #{$idx} lies outside original image bounds ({$pattern->image_width}×{$pattern->image_height} px).",
                    );
                }
            }
        }

        return DB::transaction(function () use ($pattern, $validated): Pattern {
            $updates = [
                'polygon_data' => $validated,
                'processing_status' => PatternProcessingStatus::NeedsReview,
                'is_confirmed' => false,
                'confirmed_at' => null,
            ];

            if (is_numeric($pattern->scale_factor) && (float) $pattern->scale_factor > 0.0) {
                $scale = (float) $pattern->scale_factor;
                $bbox = PolygonGeometry::calculateBoundingBox($validated);
                $pixelArea = PolygonGeometry::calculateArea($validated);

                $updates['width_mm'] = round($bbox['width'] * $scale, 2);
                $updates['height_mm'] = round($bbox['height'] * $scale, 2);
                $updates['area_mm2'] = round($pixelArea * ($scale * $scale), 2);
            }

            $pattern->update($updates);
            $this->syncParentModelsReadiness($pattern);

            return $pattern->fresh() ?? $pattern;
        });
    }

    /**
     * Restore polygon_data back to the immutable original_polygon_data detected by OpenCV.
     */
    public function resetPolygonToOriginal(Pattern $pattern): Pattern
    {
        $original = $pattern->original_polygon_data;
        if (! is_array($original) || count($original) < 3) {
            throw new InvalidArgumentException('No original OpenCV detection polygon is available to reset to.');
        }

        return $this->updatePolygon($pattern, $original);
    }

    /**
     * Perform manual physical dimension calibration from a known physical width or height (mm or cm).
     */
    public function calibrateDimensions(
        Pattern $pattern,
        string $knownAxis,
        float $knownValue,
        string $unit,
    ): Pattern {
        $axis = strtolower(trim($knownAxis));
        if (! in_array($axis, ['width', 'height'], true)) {
            throw new InvalidArgumentException('Calibration reference axis must be either width or height.');
        }

        $normalizedUnit = strtolower(trim($unit));
        if (! in_array($normalizedUnit, ['mm', 'cm'], true)) {
            throw new InvalidArgumentException('Calibration unit must be either mm or cm.');
        }

        if (! is_finite($knownValue) || $knownValue <= 0.0) {
            throw new InvalidArgumentException('Physical calibration value must be greater than zero.');
        }

        $polygon = $pattern->polygon_data;
        if (! is_array($polygon) || count($polygon) < 3) {
            throw new InvalidArgumentException('A valid polygon boundary is required before calibrating physical dimensions.');
        }

        $validatedPolygon = PolygonGeometry::validate($polygon);
        $bbox = PolygonGeometry::calculateBoundingBox($validatedPolygon);
        $pixelArea = PolygonGeometry::calculateArea($validatedPolygon);

        $referencePixels = $axis === 'width' ? $bbox['width'] : $bbox['height'];
        if ($referencePixels <= 0.0) {
            throw new InvalidArgumentException('Polygon pixel bounding box has zero size along the selected axis.');
        }

        $knownMm = $normalizedUnit === 'cm' ? ($knownValue * 10.0) : $knownValue;
        if ($knownMm > 100000.0) {
            throw new InvalidArgumentException('Physical calibration dimension exceeds maximum supported garment bounds.');
        }

        $scaleFactor = $knownMm / $referencePixels;
        $widthMm = round($bbox['width'] * $scaleFactor, 2);
        $heightMm = round($bbox['height'] * $scaleFactor, 2);
        $areaMm2 = round($pixelArea * ($scaleFactor * $scaleFactor), 2);

        return DB::transaction(function () use ($pattern, $scaleFactor, $widthMm, $heightMm, $areaMm2): Pattern {
            $updates = [
                'scale_factor' => number_format($scaleFactor, 6, '.', ''),
                'width_mm' => number_format($widthMm, 2, '.', ''),
                'height_mm' => number_format($heightMm, 2, '.', ''),
                'area_mm2' => number_format($areaMm2, 2, '.', ''),
            ];

            if (! $pattern->is_confirmed && $pattern->processing_status !== PatternProcessingStatus::NeedsReview) {
                $updates['processing_status'] = PatternProcessingStatus::NeedsReview;
            }

            $pattern->update($updates);
            $this->syncParentModelsReadiness($pattern);

            return $pattern->fresh() ?? $pattern;
        });
    }

    /**
     * Mark a pattern as confirmed once its geometry is valid and physical dimensions are calibrated.
     */
    public function confirmPattern(Pattern $pattern): Pattern
    {
        $polygon = $pattern->polygon_data;
        if (! is_array($polygon) || count($polygon) < 3) {
            throw new InvalidArgumentException('Pattern polygon must contain at least 3 valid vertices before confirmation.');
        }

        PolygonGeometry::validate($polygon);

        if (
            ! is_numeric($pattern->width_mm)
            || (float) $pattern->width_mm <= 0.0
            || ! is_numeric($pattern->height_mm)
            || (float) $pattern->height_mm <= 0.0
            || ! is_numeric($pattern->area_mm2)
            || (float) $pattern->area_mm2 <= 0.0
            || ! is_numeric($pattern->scale_factor)
            || (float) $pattern->scale_factor <= 0.0
        ) {
            throw new InvalidArgumentException('Pattern physical dimensions must be calibrated before confirming.');
        }

        return DB::transaction(function () use ($pattern): Pattern {
            $pattern->update([
                'processing_status' => PatternProcessingStatus::Confirmed,
                'is_confirmed' => true,
                'confirmed_at' => now(),
            ]);

            $this->syncParentModelsReadiness($pattern);

            return $pattern->fresh() ?? $pattern;
        });
    }

    /**
     * Update pattern name, quantity, rotation constraints, and optional grain direction within a garment model.
     *
     * @param  array{
     *     name?: string,
     *     quantity?: int,
     *     rotation_rules?: array<string, mixed>,
     *     grain_direction?: string|null
     * }  $config
     */
    public function updatePatternConfiguration(
        GarmentModel $garmentModel,
        Pattern $pattern,
        array $config,
    ): GarmentModelPattern {
        $pivot = GarmentModelPattern::query()
            ->where('garment_model_id', $garmentModel->id)
            ->where('pattern_id', $pattern->id)
            ->firstOrFail();

        return DB::transaction(function () use ($pattern, $pivot, $config): GarmentModelPattern {
            $normalizedGrain = array_key_exists('grain_direction', $config)
                ? GarmentModelPattern::normalizeGrainDirection($config['grain_direction'])
                : $pivot->grain_direction;

            $patternUpdates = [];
            if (isset($config['name']) && trim($config['name']) !== '') {
                $patternUpdates['name'] = trim($config['name']);
            }
            if (array_key_exists('grain_direction', $config)) {
                $patternUpdates['grain_direction'] = match ($normalizedGrain) {
                    'vertical' => GrainDirection::Vertical,
                    'horizontal' => GrainDirection::Horizontal,
                    'bidirectional' => GrainDirection::Bidirectional,
                    'bias' => GrainDirection::Bias,
                    default => null,
                };
            }

            if ($patternUpdates !== []) {
                $pattern->update($patternUpdates);
            }

            $pivotUpdates = [
                'grain_direction' => $normalizedGrain,
            ];

            if (isset($config['quantity'])) {
                if ($config['quantity'] < 1) {
                    throw new InvalidArgumentException('Quantity must be a positive integer.');
                }
                $pivotUpdates['quantity'] = $config['quantity'];
            }

            if (isset($config['rotation_rules'])) {
                $pivotUpdates['rotation_rules'] = GarmentModelPattern::normalizeRotationRules($config['rotation_rules']);
            }

            $pivot->update($pivotUpdates);

            return $pivot->fresh() ?? $pivot;
        });
    }

    /**
     * Reuse a pattern in another (or same) garment model via strict copy semantics (new DB record + independent file copy).
     */
    public function copyPatternToModel(
        User $user,
        Pattern $source,
        GarmentModel $targetModel,
        ?int $quantityOverride = null,
    ): Pattern {
        if (! $source->isOwnedBy($user) || ! $targetModel->isOwnedBy($user)) {
            throw new InvalidArgumentException('You can only copy patterns between garment models that you own.');
        }

        $diskName = (string) config('pattern_processing.storage_disk', 'local');
        $baseDir = trim((string) config('pattern_processing.storage_directory', 'garment-patterns'), '/');
        $disk = Storage::disk($diskName);

        $copiedImagePath = null;
        if ($source->original_image_path !== null && trim($source->original_image_path) !== '') {
            $ext = pathinfo($source->original_image_path, PATHINFO_EXTENSION) ?: 'png';
            $newRelativePath = "{$baseDir}/{$user->id}/".Str::uuid()->toString().'.'.$ext;

            if ($disk->exists($source->original_image_path)) {
                $copied = $disk->copy($source->original_image_path, $newRelativePath);
                if (! $copied) {
                    throw new RuntimeException('Failed to duplicate pattern image asset in private storage.');
                }
                $copiedImagePath = $newRelativePath;
            }
        }

        try {
            return DB::transaction(function () use (
                $user,
                $source,
                $targetModel,
                $copiedImagePath,
                $quantityOverride
            ): Pattern {
                $sourcePivot = $source->garmentModelItems()->latest('id')->first();

                $newName = $targetModel->patterns()->where('name', $source->name)->exists()
                    ? $source->name.' (Copy)'
                    : $source->name;

                $copiedOriginalPolygon = is_array($source->original_polygon_data)
                    ? array_map(
                        static fn (array $pt): array => ['x' => (float) $pt['x'], 'y' => (float) $pt['y']],
                        $source->original_polygon_data,
                    )
                    : null;

                $copiedPolygon = is_array($source->polygon_data)
                    ? array_map(
                        static fn (array $pt): array => ['x' => (float) $pt['x'], 'y' => (float) $pt['y']],
                        $source->polygon_data,
                    )
                    : null;

                $newPattern = Pattern::query()->create([
                    'user_id' => $user->id,
                    'name' => $newName,
                    'description' => $source->description,
                    'image_path' => null,
                    'original_image_path' => $copiedImagePath,
                    'image_mime_type' => $source->image_mime_type,
                    'image_size_bytes' => $source->image_size_bytes,
                    'image_width' => $source->image_width,
                    'image_height' => $source->image_height,
                    'original_polygon_data' => $copiedOriginalPolygon,
                    'polygon_data' => $copiedPolygon,
                    'width' => $source->width,
                    'height' => $source->height,
                    'area' => $source->area,
                    'width_mm' => $source->width_mm,
                    'height_mm' => $source->height_mm,
                    'area_mm2' => $source->area_mm2,
                    'scale_factor' => $source->scale_factor,
                    'grain_direction' => $source->grain_direction,
                    'is_system' => false,
                    'processing_status' => $source->processing_status,
                    'is_confirmed' => $source->is_confirmed,
                    'confirmed_at' => $source->is_confirmed ? ($source->confirmed_at ?? now()) : null,
                    'copied_from_pattern_id' => $source->id,
                ]);

                $latestJob = $source->latestDetectionJob()->first();
                if ($latestJob !== null) {
                    PatternDetectionJob::query()->create([
                        'pattern_id' => $newPattern->id,
                        'status' => $latestJob->status,
                        'detection_method' => $latestJob->detection_method,
                        'detection_result' => $latestJob->detection_result,
                        'error_message' => $latestJob->error_message,
                        'started_at' => $latestJob->started_at,
                        'completed_at' => $latestJob->completed_at,
                    ]);
                }

                GarmentModelPattern::query()->create([
                    'garment_model_id' => $targetModel->id,
                    'pattern_id' => $newPattern->id,
                    'quantity' => $quantityOverride !== null && $quantityOverride >= 1
                        ? $quantityOverride
                        : ($sourcePivot !== null ? $sourcePivot->quantity : 1),
                    'rotation_rules' => $sourcePivot !== null
                        ? $sourcePivot->rotation_rules
                        : GarmentModelPattern::defaultRotationRules(),
                    'grain_direction' => $sourcePivot?->grain_direction,
                ]);

                $this->syncReadinessStatus($targetModel);

                return $newPattern;
            });
        } catch (Throwable $exception) {
            if ($copiedImagePath !== null && $disk->exists($copiedImagePath)) {
                $disk->delete($copiedImagePath);
            }
            throw $exception;
        }
    }

    /**
     * Detach a pattern from a garment model and optionally delete the underlying pattern if unreferenced.
     */
    public function removePatternFromModel(
        GarmentModel $garmentModel,
        Pattern $pattern,
        bool $deleteIfUnused = true,
    ): void {
        $diskName = (string) config('pattern_processing.storage_disk', 'local');
        $imageToDelete = null;

        DB::transaction(function () use ($garmentModel, $pattern, $deleteIfUnused, &$imageToDelete): void {
            GarmentModelPattern::query()
                ->where('garment_model_id', $garmentModel->id)
                ->where('pattern_id', $pattern->id)
                ->delete();

            if (
                $deleteIfUnused
                && ! $pattern->is_system
                && ! $pattern->garmentModelItems()->exists()
                && ! $pattern->layoutPlacements()->exists()
                && ! $pattern->bundleItems()->exists()
            ) {
                $imageToDelete = $pattern->original_image_path;
                $pattern->delete();
            }

            $this->syncReadinessStatus($garmentModel);
        });

        if (is_string($imageToDelete) && $imageToDelete !== '' && Storage::disk($diskName)->exists($imageToDelete)) {
            Storage::disk($diskName)->delete($imageToDelete);
        }
    }

    /**
     * Re-evaluate and persist the garment model's draft/ready status.
     */
    public function syncReadinessStatus(GarmentModel $garmentModel): GarmentModel
    {
        $allReady = $garmentModel->hasAllPatternsConfirmedAndValid();
        $nextStatus = $allReady ? GarmentModelStatus::Ready : GarmentModelStatus::Draft;

        if ($garmentModel->status !== $nextStatus) {
            $garmentModel->update(['status' => $nextStatus]);
        }

        return $garmentModel->fresh() ?? $garmentModel;
    }

    private function syncParentModelsReadiness(Pattern $pattern): void
    {
        $models = $pattern->garmentModels()->get();
        foreach ($models as $model) {
            $this->syncReadinessStatus($model);
        }
    }

    private function validateSingleImageUpload(UploadedFile $file, int $maxBytes): ?string
    {
        if (! $file->isValid()) {
            return 'File upload was interrupted or invalid.';
        }

        $size = (int) ($file->getSize() ?: 0);
        if ($size <= 0) {
            return 'Uploaded file is empty.';
        }

        if ($size > $maxBytes) {
            $maxMb = round($maxBytes / (1024 * 1024), 1);

            return "File exceeds the maximum allowed size of {$maxMb} MB.";
        }

        $ext = strtolower($file->getClientOriginalExtension());
        if ($ext !== '' && ! in_array($ext, ['png', 'jpg', 'jpeg'], true)) {
            return 'Unsupported image extension. Allowed formats: PNG, JPG, JPEG.';
        }

        $mime = strtolower((string) $file->getMimeType());
        if (! in_array($mime, ['image/png', 'image/jpeg', 'image/pjpeg'], true)) {
            return 'Unsupported MIME type. Allowed formats: PNG, JPG, JPEG.';
        }

        return null;
    }

    private function derivePatternNameFromFilename(string $filename): string
    {
        $base = pathinfo($filename, PATHINFO_FILENAME);
        $cleaned = trim((string) preg_replace('/[_\-]+/', ' ', $base));
        $cleaned = trim((string) preg_replace('/\s+/', ' ', $cleaned));

        if ($cleaned === '') {
            return 'Pattern Piece';
        }

        return mb_substr(ucwords($cleaned), 0, 140);
    }
}
