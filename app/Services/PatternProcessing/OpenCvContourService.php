<?php

namespace App\Services\PatternProcessing;

use App\Support\PolygonGeometry;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use RuntimeException;

class OpenCvContourService
{
    /**
     * Execute the Python + OpenCV contour detection pipeline safely against an image in private storage.
     *
     * @return array{
     *     status: 'needs_review'|'needs_manual_drawing',
     *     image_width: int,
     *     image_height: int,
     *     exif_transposed: bool,
     *     polygon: list<array{x: float, y: float}>|null,
     *     candidate_polygons: list<list<array{x: float, y: float}>>,
     *     bounding_box: array{x: float, y: float, width: float, height: float}|null,
     *     contour_area: float,
     *     detection_method: string,
     *     ambiguous_candidates: bool,
     *     perspective_warning: bool,
     *     candidates_evaluated: int,
     *     message: string
     * }
     */
    public function detectFromStoragePath(string $relativeStoragePath): array
    {
        $safeImagePath = $this->resolveSafePrivateImagePath($relativeStoragePath);
        $pythonBinary = $this->resolvePythonBinary();
        $workerScript = $this->resolveWorkerScriptPath();
        $timeout = max(5, (int) config('pattern_processing.timeout_seconds', 45));

        $result = Process::timeout($timeout)->run([
            $pythonBinary,
            $workerScript,
            '--input',
            $safeImagePath,
        ]);

        $stdout = trim($result->output());
        $stderr = trim($result->errorOutput());

        /** @var mixed $decoded */
        $decoded = $stdout !== '' ? json_decode($stdout, true) : null;

        if (! $result->successful()) {
            $workerError = is_array($decoded) && isset($decoded['error']) && is_string($decoded['error'])
                ? $decoded['error']
                : 'OpenCV worker exited with non-zero status.';

            Log::error('OpenCV contour worker process failed', [
                'exit_code' => $result->exitCode(),
                'worker_error' => $workerError,
                'stderr' => mb_substr($stderr, 0, 1000),
            ]);

            throw new RuntimeException('Pattern contour detection failed: '.$workerError);
        }

        if (! is_array($decoded)) {
            Log::error('OpenCV contour worker returned non-JSON output', [
                'stdout_preview' => mb_substr($stdout, 0, 500),
                'stderr' => mb_substr($stderr, 0, 500),
            ]);

            throw new RuntimeException('OpenCV worker returned an unreadable detection payload.');
        }

        return $this->validateAndNormalizeWorkerPayload($decoded);
    }

    /**
     * Resolve and strictly verify that the target image resides inside the configured private storage root.
     */
    public function resolveSafePrivateImagePath(string $relativeStoragePath): string
    {
        $cleaned = trim(str_replace('\\', '/', $relativeStoragePath));
        if ($cleaned === '' || str_contains($cleaned, "\0") || str_contains($cleaned, '..')) {
            throw new InvalidArgumentException('Invalid pattern storage path.');
        }

        $diskName = (string) config('pattern_processing.storage_disk', 'local');
        $disk = Storage::disk($diskName);

        $rootPath = realpath($disk->path(''));
        if ($rootPath === false) {
            throw new RuntimeException("Private storage root for disk [{$diskName}] could not be resolved.");
        }

        $candidatePath = $disk->path(ltrim($cleaned, '/'));
        $realFile = realpath($candidatePath);

        $normalizedRoot = rtrim(strtolower(str_replace('/', DIRECTORY_SEPARATOR, $rootPath)), DIRECTORY_SEPARATOR)
            .DIRECTORY_SEPARATOR;
        $normalizedFile = $realFile !== false
            ? strtolower(str_replace('/', DIRECTORY_SEPARATOR, $realFile))
            : '';

        if ($realFile === false || ! str_starts_with($normalizedFile, $normalizedRoot) || ! is_file($realFile)) {
            throw new RuntimeException('Pattern image file does not exist inside private storage.');
        }

        return $realFile;
    }

    /**
     * Resolve the Python interpreter binary configured for OpenCV execution.
     */
    public function resolvePythonBinary(): string
    {
        $configured = config('pattern_processing.python_binary');
        if (is_string($configured) && trim($configured) !== '') {
            $trimmed = trim($configured);
            $relativeCandidate = base_path($trimmed);
            if (is_file($relativeCandidate)) {
                $real = realpath($relativeCandidate);

                return $real !== false ? $real : $relativeCandidate;
            }

            if (is_file($trimmed)) {
                $real = realpath($trimmed);

                return $real !== false ? $real : $trimmed;
            }

            return $trimmed;
        }

        foreach (['.venv/Scripts/python.exe', '.venv/bin/python'] as $localVenvPath) {
            $full = base_path($localVenvPath);
            if (is_file($full)) {
                $real = realpath($full);

                return $real !== false ? $real : $full;
            }
        }

        return PHP_OS_FAMILY === 'Windows' ? 'python' : 'python3';
    }

    private function resolveWorkerScriptPath(): string
    {
        $configured = config('pattern_processing.worker_script');
        $scriptPath = is_string($configured) && $configured !== ''
            ? $configured
            : base_path('scripts/opencv_contour_worker.py');

        $realScript = realpath($scriptPath);
        if ($realScript === false || ! is_file($realScript)) {
            throw new RuntimeException('OpenCV contour worker script is missing.');
        }

        return $realScript;
    }

    /**
     * @param  array<mixed, mixed>  $payload
     * @return array{
     *     status: 'needs_review'|'needs_manual_drawing',
     *     image_width: int,
     *     image_height: int,
     *     exif_transposed: bool,
     *     polygon: list<array{x: float, y: float}>|null,
     *     candidate_polygons: list<list<array{x: float, y: float}>>,
     *     bounding_box: array{x: float, y: float, width: float, height: float}|null,
     *     contour_area: float,
     *     detection_method: string,
     *     ambiguous_candidates: bool,
     *     perspective_warning: bool,
     *     candidates_evaluated: int,
     *     message: string
     * }
     */
    private function validateAndNormalizeWorkerPayload(array $payload): array
    {
        $status = isset($payload['status']) && is_string($payload['status'])
            ? $payload['status']
            : 'failed';

        if (! in_array($status, ['needs_review', 'needs_manual_drawing'], true)) {
            $error = isset($payload['error']) && is_string($payload['error'])
                ? $payload['error']
                : 'Unsupported detection status returned by worker.';
            throw new RuntimeException($error);
        }

        $imageWidth = isset($payload['image_width']) && is_numeric($payload['image_width'])
            ? (int) $payload['image_width']
            : 0;
        $imageHeight = isset($payload['image_height']) && is_numeric($payload['image_height'])
            ? (int) $payload['image_height']
            : 0;

        if ($imageWidth < 16 || $imageHeight < 16) {
            throw new RuntimeException('Detected image dimensions are invalid.');
        }

        $detectionMethod = isset($payload['detection_method']) && is_string($payload['detection_method'])
            ? $payload['detection_method']
            : 'none';
        $exifTransposed = (bool) ($payload['exif_transposed'] ?? false);
        $ambiguous = (bool) ($payload['ambiguous_candidates'] ?? false);
        $perspectiveWarning = (bool) ($payload['perspective_warning'] ?? false);
        $candidatesEvaluated = isset($payload['candidates_evaluated']) && is_numeric($payload['candidates_evaluated'])
            ? (int) $payload['candidates_evaluated']
            : 0;
        $message = isset($payload['message']) && is_string($payload['message'])
            ? $payload['message']
            : '';

        if ($status === 'needs_manual_drawing' || ! isset($payload['polygon']) || ! is_array($payload['polygon'])) {
            return [
                'status' => 'needs_manual_drawing',
                'image_width' => $imageWidth,
                'image_height' => $imageHeight,
                'exif_transposed' => $exifTransposed,
                'polygon' => null,
                'candidate_polygons' => [],
                'bounding_box' => null,
                'contour_area' => 0.0,
                'detection_method' => $detectionMethod,
                'ambiguous_candidates' => false,
                'perspective_warning' => false,
                'candidates_evaluated' => $candidatesEvaluated,
                'message' => $message !== ''
                    ? $message
                    : 'No reliable contour could be extracted automatically. Please draw the boundary manually.',
            ];
        }

        $clampedRawPoints = $this->clampPointsToImageBounds($payload['polygon'], $imageWidth, $imageHeight);

        try {
            $validatedPolygon = PolygonGeometry::validate($clampedRawPoints);
        } catch (InvalidArgumentException) {
            return [
                'status' => 'needs_manual_drawing',
                'image_width' => $imageWidth,
                'image_height' => $imageHeight,
                'exif_transposed' => $exifTransposed,
                'polygon' => null,
                'candidate_polygons' => [],
                'bounding_box' => null,
                'contour_area' => 0.0,
                'detection_method' => $detectionMethod,
                'ambiguous_candidates' => false,
                'perspective_warning' => false,
                'candidates_evaluated' => $candidatesEvaluated,
                'message' => 'Detected contour geometry was degenerate. Please draw the polygon boundary manually.',
            ];
        }

        $bounds = PolygonGeometry::calculateBounds($validatedPolygon);
        $area = PolygonGeometry::calculateArea($validatedPolygon);

        $candidatePolygons = [];
        if (isset($payload['candidate_polygons']) && is_array($payload['candidate_polygons'])) {
            foreach ($payload['candidate_polygons'] as $candidateRaw) {
                if (! is_array($candidateRaw)) {
                    continue;
                }
                try {
                    $clampedCandidate = $this->clampPointsToImageBounds($candidateRaw, $imageWidth, $imageHeight);
                    $candidatePolygons[] = PolygonGeometry::validate($clampedCandidate);
                } catch (InvalidArgumentException) {
                    continue;
                }
            }
        }

        return [
            'status' => 'needs_review',
            'image_width' => $imageWidth,
            'image_height' => $imageHeight,
            'exif_transposed' => $exifTransposed,
            'polygon' => $validatedPolygon,
            'candidate_polygons' => $candidatePolygons,
            'bounding_box' => [
                'x' => $bounds['min_x'],
                'y' => $bounds['min_y'],
                'width' => $bounds['width'],
                'height' => $bounds['height'],
            ],
            'contour_area' => $area,
            'detection_method' => $detectionMethod,
            'ambiguous_candidates' => $ambiguous,
            'perspective_warning' => $perspectiveWarning,
            'candidates_evaluated' => $candidatesEvaluated,
            'message' => $message !== ''
                ? $message
                : 'Contour detected. Review and adjust vertices before confirming.',
        ];
    }

    /**
     * Ensure every coordinate lies within [0..imageWidth, 0..imageHeight] in top-left pixel space.
     *
     * @param  array<int|string, mixed>  $rawPoints
     * @return list<array{x: float, y: float}>
     */
    private function clampPointsToImageBounds(array $rawPoints, int $imageWidth, int $imageHeight): array
    {
        $clamped = [];
        foreach ($rawPoints as $pt) {
            if (! is_array($pt)) {
                continue;
            }
            $x = $pt['x'] ?? $pt[0] ?? null;
            $y = $pt['y'] ?? $pt[1] ?? null;
            if (! is_numeric($x) || ! is_numeric($y)) {
                continue;
            }
            $clamped[] = [
                'x' => round(min((float) $imageWidth, max(0.0, (float) $x)), 2),
                'y' => round(min((float) $imageHeight, max(0.0, (float) $y)), 2),
            ];
        }

        return $clamped;
    }
}
