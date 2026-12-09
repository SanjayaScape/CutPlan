<?php

namespace App\Services;

use App\Enums\LayoutStatus;
use App\Enums\OptimizationJobStatus;
use App\Enums\ProjectStatus;
use App\Models\Fabric;
use App\Models\Layout;
use App\Models\LayoutPlacement;
use App\Models\OptimizationJob;
use App\Models\Pattern;
use App\Models\PinnedPattern;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    private const DEFAULT_PREVIEW_PATH = 'M8 6 L16 4 L22 9 L28 4 L36 6 L40 18 L34 20 L34 42 L10 42 L10 20 L4 18 Z';

    /**
     * Normalize requested chart period to supported values.
     */
    public function normalizePeriod(?string $period): string
    {
        $candidate = is_string($period) ? strtolower(trim($period)) : 'monthly';

        return in_array($candidate, ['weekly', 'monthly', 'yearly'], true)
            ? $candidate
            : 'monthly';
    }

    /**
     * Compute overview statistics using direct SQL aggregations scoped to the authenticated user.
     *
     * Average utilization aggregation rule:
     * Computes ROUND(AVG(layouts.utilization_percentage), 2) across non-archived layouts
     * belonging strictly to completed optimization jobs inside non-deleted projects owned by $user.
     * Returns null when no completed optimization layouts exist.
     *
     * @return array{
     *     total_projects: int,
     *     projects_by_status: array{draft: int, active: int, completed: int, archived: int},
     *     total_fabrics: int,
     *     average_utilization: float|null,
     *     total_optimizations: int,
     *     optimizations_by_status: array{pending: int, processing: int, completed: int, failed: int}
     * }
     */
    public function getOverviewStatistics(User $user): array
    {
        $projectRows = DB::table('projects')
            ->where('user_id', $user->id)
            ->whereNull('deleted_at')
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $projectsByStatus = [
            'draft' => (int) ($projectRows[ProjectStatus::Draft->value] ?? 0),
            'active' => (int) ($projectRows[ProjectStatus::Active->value] ?? 0),
            'completed' => (int) ($projectRows[ProjectStatus::Completed->value] ?? 0),
            'archived' => (int) ($projectRows[ProjectStatus::Archived->value] ?? 0),
        ];

        $totalProjects = array_sum($projectsByStatus);

        $totalFabrics = (int) DB::table('fabrics')
            ->join('projects', 'projects.id', '=', 'fabrics.project_id')
            ->where('projects.user_id', $user->id)
            ->whereNull('projects.deleted_at')
            ->distinct()
            ->count('fabrics.id');

        $jobRows = DB::table('optimization_jobs')
            ->join('projects', 'projects.id', '=', 'optimization_jobs.project_id')
            ->where('projects.user_id', $user->id)
            ->whereNull('projects.deleted_at')
            ->selectRaw('optimization_jobs.status as status, COUNT(optimization_jobs.id) as aggregate')
            ->groupBy('optimization_jobs.status')
            ->pluck('aggregate', 'status');

        $optimizationsByStatus = [
            'pending' => (int) ($jobRows[OptimizationJobStatus::Pending->value] ?? 0),
            'processing' => (int) ($jobRows[OptimizationJobStatus::Processing->value] ?? 0),
            'completed' => (int) ($jobRows[OptimizationJobStatus::Completed->value] ?? 0),
            'failed' => (int) ($jobRows[OptimizationJobStatus::Failed->value] ?? 0),
        ];

        $totalOptimizations = array_sum($optimizationsByStatus);

        $avgRaw = DB::table('layouts')
            ->join('optimization_jobs', 'optimization_jobs.id', '=', 'layouts.optimization_job_id')
            ->join('projects', 'projects.id', '=', 'optimization_jobs.project_id')
            ->where('projects.user_id', $user->id)
            ->whereNull('projects.deleted_at')
            ->where('optimization_jobs.status', OptimizationJobStatus::Completed->value)
            ->where('layouts.status', '!=', LayoutStatus::Archived->value)
            ->avg('layouts.utilization_percentage');

        $averageUtilization = $avgRaw !== null ? round((float) $avgRaw, 2) : null;

        return [
            'total_projects' => $totalProjects,
            'projects_by_status' => $projectsByStatus,
            'total_fabrics' => $totalFabrics,
            'average_utilization' => $averageUtilization,
            'total_optimizations' => $totalOptimizations,
            'optimizations_by_status' => $optimizationsByStatus,
        ];
    }

    /**
     * Aggregate completed fabric utilization history grouped by period (weekly, monthly, yearly).
     *
     * @return array{
     *     period: string,
     *     points: list<array{
     *         bucket: string,
     *         average_utilization: float,
     *         optimization_count: int
     *     }>
     * }
     */
    public function getUtilizationChart(User $user, ?string $period = 'monthly'): array
    {
        $normalizedPeriod = $this->normalizePeriod($period);

        $startDate = match ($normalizedPeriod) {
            'weekly' => now()->subDays(6)->startOfDay(),
            'yearly' => now()->subMonths(11)->startOfMonth(),
            default => now()->subDays(29)->startOfDay(),
        };

        $driver = DB::connection()->getDriverName();
        $timestampExpr = 'COALESCE(optimization_jobs.completed_at, layouts.created_at)';

        if ($driver === 'sqlite') {
            $bucketExpr = $normalizedPeriod === 'yearly'
                ? "strftime('%Y-%m', {$timestampExpr})"
                : "strftime('%Y-%m-%d', {$timestampExpr})";
        } else {
            $bucketExpr = $normalizedPeriod === 'yearly'
                ? "DATE_FORMAT({$timestampExpr}, '%Y-%m')"
                : "DATE_FORMAT({$timestampExpr}, '%Y-%m-%d')";
        }

        $rows = DB::table('layouts')
            ->join('optimization_jobs', 'optimization_jobs.id', '=', 'layouts.optimization_job_id')
            ->join('projects', 'projects.id', '=', 'optimization_jobs.project_id')
            ->where('projects.user_id', $user->id)
            ->whereNull('projects.deleted_at')
            ->where('optimization_jobs.status', OptimizationJobStatus::Completed->value)
            ->where('layouts.status', '!=', LayoutStatus::Archived->value)
            ->whereRaw("{$timestampExpr} >= ?", [$startDate->toDateTimeString()])
            ->selectRaw("{$bucketExpr} as bucket")
            ->selectRaw('AVG(layouts.utilization_percentage) as avg_utilization')
            ->selectRaw('COUNT(DISTINCT optimization_jobs.id) as job_count')
            ->groupByRaw($bucketExpr)
            ->orderBy('bucket')
            ->get();

        $points = [];
        foreach ($rows as $row) {
            if (! isset($row->bucket) || ! is_string($row->bucket)) {
                continue;
            }

            $points[] = [
                'bucket' => $row->bucket,
                'average_utilization' => round((float) ($row->avg_utilization ?? 0), 2),
                'optimization_count' => (int) ($row->job_count ?? 0),
            ];
        }

        return [
            'period' => $normalizedPeriod,
            'points' => $points,
        ];
    }

    /**
     * Retrieve the authenticated user's projects with eager-loaded fabrics and completed layout data.
     *
     * @return list<array{
     *     id: string,
     *     numericId: int,
     *     name: string,
     *     description: string|null,
     *     category: string,
     *     categoryLabel: string,
     *     fabricSpec: string,
     *     pieceCount: int,
     *     lastEdited: string,
     *     createdAt: string|null,
     *     updatedAt: string|null,
     *     editedAt: int,
     *     pinned: bool,
     *     status: string,
     *     utilizationPercentage: float|null,
     *     previewPaths: list<string>,
     *     pieceLabels: list<string>
     * }>
     */
    public function getUserProjects(User $user, int $limit = 50): array
    {
        $projects = Project::query()
            ->ownedBy($user)
            ->select([
                'id',
                'user_id',
                'name',
                'description',
                'status',
                'is_pinned',
                'created_at',
                'updated_at',
            ])
            ->with([
                'fabrics' => fn ($query) => $query
                    ->select([
                        'id',
                        'project_id',
                        'name',
                        'width',
                        'height',
                        'area',
                        'polygon_data',
                        'status',
                    ])
                    ->latest('id'),
                'optimizationJobs' => fn ($query) => $query
                    ->select(['id', 'project_id', 'fabric_id', 'status', 'completed_at'])
                    ->where('status', OptimizationJobStatus::Completed)
                    ->latest('completed_at')
                    ->with([
                        'layouts' => fn ($layoutQuery) => $layoutQuery
                            ->select([
                                'id',
                                'optimization_job_id',
                                'utilization_percentage',
                                'status',
                            ])
                            ->where('status', '!=', LayoutStatus::Archived)
                            ->orderByDesc('utilization_percentage')
                            ->with([
                                'placements' => fn ($placementQuery) => $placementQuery
                                    ->select([
                                        'id',
                                        'layout_id',
                                        'pattern_id',
                                        'quantity',
                                        'polygon_data',
                                    ])
                                    ->with('pattern:id,name,polygon_data'),
                            ]),
                    ]),
            ])
            ->orderByDesc('is_pinned')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->limit(max(1, $limit))
            ->get();

        $mapped = [];
        foreach ($projects as $project) {
            $mapped[] = $this->formatProjectForDashboard($project);
        }

        return $mapped;
    }

    /**
     * Build the Pattern Library items from real database patterns accessible by the user.
     *
     * @return list<array{
     *     id: string,
     *     numericId?: int,
     *     category: string,
     *     number: string,
     *     name: string,
     *     subtitle: string,
     *     patternCount: int,
     *     pieceCount: int,
     *     pinned: bool,
     *     previewPaths: list<string>,
     *     customImageUrl?: string,
     *     isCustom: bool,
     *     samplePieces: list<array{code: string, name: string, path: string}>
     * }>
     */
    public function getPatternLibrary(User $user): array
    {
        $patterns = Pattern::query()
            ->accessibleBy($user)
            ->where('is_confirmed', true)
            ->select([
                'id',
                'user_id',
                'name',
                'description',
                'image_path',
                'polygon_data',
                'width',
                'height',
                'area',
                'is_system',
                'created_at',
            ])
            ->orderByDesc('is_system')
            ->orderBy('id')
            ->get();

        $pinnedKeys = PinnedPattern::query()
            ->where('user_id', $user->id)
            ->pluck('pattern_key')
            ->flip();

        /** @var array<string, list<Pattern>> $systemGroups */
        $systemGroups = [
            'shirts' => [],
            'trousers' => [],
            'hoodies' => [],
            'jackets' => [],
        ];

        /** @var list<Pattern> $customPatterns */
        $customPatterns = [];

        foreach ($patterns as $pattern) {
            if ($pattern->is_system) {
                $cat = $this->detectCategoryFromText($pattern->name.' '.($pattern->description ?? ''));
                $bucket = isset($systemGroups[$cat]) ? $cat : 'shirts';
                $systemGroups[$bucket][] = $pattern;
            } else {
                $customPatterns[] = $pattern;
            }
        }

        $categoryMeta = [
            'shirts' => [
                'name' => 'Shirts',
                'subtitle' => 'Tailored & relaxed button-down blocks',
            ],
            'trousers' => [
                'name' => 'Trousers',
                'subtitle' => 'Straight, pleated & workwear leg cuts',
            ],
            'hoodies' => [
                'name' => 'Hoodies',
                'subtitle' => 'Boxy pullover & raglan fleece silhouettes',
            ],
            'jackets' => [
                'name' => 'Jackets',
                'subtitle' => 'Chore coats, utility shells & lined outerwear',
            ],
        ];

        $items = [];
        $index = 1;

        foreach ($categoryMeta as $catId => $meta) {
            $group = $systemGroups[$catId];
            if ($group === []) {
                continue;
            }

            $previewPaths = [];
            $samplePieces = [];

            foreach ($group as $idx => $pattern) {
                $svgPath = $this->polygonToSvgPath($pattern->polygon_data ?? []);
                if (count($previewPaths) < 3) {
                    $previewPaths[] = $svgPath;
                }
                $samplePieces[] = [
                    'code' => strtoupper(substr($catId, 0, 2)).'-'.str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT),
                    'name' => $pattern->name,
                    'path' => $svgPath,
                ];
            }

            $items[] = [
                'id' => $catId,
                'category' => $catId,
                'number' => str_pad((string) $index, 2, '0', STR_PAD_LEFT),
                'name' => $meta['name'],
                'subtitle' => $meta['subtitle'],
                'patternCount' => count($group),
                'pieceCount' => count($group),
                'pinned' => $pinnedKeys->has($catId),
                'previewPaths' => $previewPaths,
                'isCustom' => false,
                'samplePieces' => $samplePieces,
            ];
            $index++;
        }

        foreach ($customPatterns as $pattern) {
            $svgPath = $this->polygonToSvgPath($pattern->polygon_data ?? []);
            $cat = $this->detectCustomCategory($pattern);

            $patternKey = 'pattern-'.$pattern->id;
            $entry = [
                'id' => $patternKey,
                'numericId' => $pattern->id,
                'category' => $cat,
                'number' => str_pad((string) $index, 2, '0', STR_PAD_LEFT),
                'name' => $pattern->name,
                'subtitle' => $this->stripCategoryPrefix($pattern->description)
                    ?: sprintf('%s × %s cm custom pattern block', $pattern->width, $pattern->height),
                'patternCount' => 1,
                'pieceCount' => 1,
                'pinned' => $pinnedKeys->has($patternKey),
                'previewPaths' => [$svgPath],
                'isCustom' => true,
                'samplePieces' => [
                    [
                        'code' => 'CTM-'.str_pad((string) $pattern->id, 2, '0', STR_PAD_LEFT),
                        'name' => $pattern->name,
                        'path' => $svgPath,
                    ],
                ],
            ];

            if ($pattern->image_path !== null && $pattern->image_path !== '') {
                $entry['customImageUrl'] = str_starts_with($pattern->image_path, 'data:') || str_starts_with($pattern->image_path, 'http') || str_starts_with($pattern->image_path, '/')
                    ? $pattern->image_path
                    : '/storage/'.ltrim($pattern->image_path, '/');
            }

            $items[] = $entry;
            $index++;
        }

        usort($items, static fn (array $a, array $b): int => ($b['pinned'] ? 1 : 0) <=> ($a['pinned'] ? 1 : 0));

        return $items;
    }

    /**
     * Convert a polygon coordinate array into a normalized SVG path inside viewBox="0 0 44 44".
     *
     * @param  array<int, array{x: float|int, y: float|int}>  $polygon
     */
    public function polygonToSvgPath(array $polygon): string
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

    /**
     * @return array{
     *     id: string,
     *     numericId: int,
     *     name: string,
     *     description: string|null,
     *     category: string,
     *     categoryLabel: string,
     *     fabricSpec: string,
     *     pieceCount: int,
     *     lastEdited: string,
     *     createdAt: string|null,
     *     updatedAt: string|null,
     *     editedAt: int,
     *     pinned: bool,
     *     status: string,
     *     utilizationPercentage: float|null,
     *     previewPaths: list<string>,
     *     pieceLabels: list<string>
     * }
     */
    private function formatProjectForDashboard(Project $project): array
    {
        /** @var Fabric|null $primaryFabric */
        $primaryFabric = $project->fabrics->first();

        $fabricSpec = 'No fabric configured yet';
        if ($primaryFabric !== null) {
            if ($primaryFabric->width !== null && $primaryFabric->height !== null) {
                $fabricSpec = sprintf(
                    '%s × %s cm · %s',
                    $this->trimDecimal($primaryFabric->width),
                    $this->trimDecimal($primaryFabric->height),
                    $primaryFabric->name,
                );
            } else {
                $fabricSpec = sprintf(
                    '%s cm² · %s',
                    $this->trimDecimal($primaryFabric->area),
                    $primaryFabric->name,
                );
            }
        }

        /** @var OptimizationJob|null $latestJob */
        $latestJob = $project->optimizationJobs->first();
        /** @var Layout|null $bestLayout */
        $bestLayout = $latestJob?->layouts->first();

        $pieceCount = 0;
        $pieceLabels = [];
        $previewPaths = [];

        if ($bestLayout !== null && $bestLayout->placements->isNotEmpty()) {
            /** @var LayoutPlacement $placement */
            foreach ($bestLayout->placements as $placement) {
                $pieceCount += $placement->quantity;
                $patternName = $placement->pattern->name;
                if (! in_array($patternName, $pieceLabels, true)) {
                    $pieceLabels[] = $patternName;
                }
                if (count($previewPaths) < 3) {
                    $previewPaths[] = $this->polygonToSvgPath($placement->pattern->polygon_data ?? []);
                }
            }
        } elseif ($primaryFabric !== null) {
            $previewPaths[] = $this->polygonToSvgPath($primaryFabric->polygon_data);
        }

        if ($previewPaths === []) {
            $previewPaths[] = self::DEFAULT_PREVIEW_PATH;
        }

        $category = $this->detectCategoryFromText(
            ($project->description ?? '').' '.$project->name.' '.implode(' ', $pieceLabels),
        );

        $categoryLabel = match ($category) {
            'shirts' => 'Shirts',
            'trousers' => 'Trousers',
            'hoodies' => 'Hoodies',
            'jackets' => 'Jackets',
            default => 'Custom',
        };

        $uiStatus = match ($project->status) {
            ProjectStatus::Active => 'In Progress',
            ProjectStatus::Completed => 'Ready to Cut',
            default => 'Draft',
        };

        $updatedAt = $project->updated_at ?? $project->created_at;
        $lastEdited = $updatedAt !== null
            ? 'Updated '.$updatedAt->diffForHumans()
            : 'Recently created';

        return [
            'id' => (string) $project->id,
            'numericId' => $project->id,
            'name' => $project->name,
            'description' => $this->stripCategoryPrefix($project->description),
            'category' => $category,
            'categoryLabel' => $categoryLabel,
            'fabricSpec' => $fabricSpec,
            'pieceCount' => $pieceCount,
            'lastEdited' => $lastEdited,
            'createdAt' => $project->created_at?->toIso8601String(),
            'updatedAt' => $project->updated_at?->toIso8601String(),
            'editedAt' => $updatedAt !== null ? $updatedAt->getTimestamp() * 1000 : 0,
            'pinned' => (bool) $project->is_pinned,
            'status' => $uiStatus,
            'utilizationPercentage' => $bestLayout !== null
                ? round((float) $bestLayout->utilization_percentage, 2)
                : null,
            'previewPaths' => $previewPaths,
            'pieceLabels' => $pieceLabels,
        ];
    }

    private function detectCategoryFromText(string $haystack): string
    {
        $lower = strtolower($haystack);

        if (preg_match('/\[category:(shirts|trousers|hoodies|jackets|custom)\]/', $lower, $matches) === 1) {
            return $matches[1];
        }

        return match (true) {
            str_contains($lower, 'shirt') || str_contains($lower, 'collar') || str_contains($lower, 'cuff') => 'shirts',
            str_contains($lower, 'trouser') || str_contains($lower, 'pant') || str_contains($lower, 'chino') || str_contains($lower, 'waistband') => 'trousers',
            str_contains($lower, 'hoodie') || str_contains($lower, 'hood') || str_contains($lower, 'fleece') => 'hoodies',
            str_contains($lower, 'jacket') || str_contains($lower, 'coat') => 'jackets',
            default => 'custom',
        };
    }

    private function detectCustomCategory(Pattern $pattern): string
    {
        $desc = strtolower($pattern->description ?? '');
        if (preg_match('/\[category:(shirts|trousers|hoodies|jackets|custom)\]/', $desc, $matches) === 1) {
            return $matches[1];
        }

        return 'custom';
    }

    private function stripCategoryPrefix(?string $text): ?string
    {
        if ($text === null) {
            return null;
        }

        $cleaned = trim((string) preg_replace('/^\[category:[a-z]+\]\s*/i', '', $text));

        return $cleaned !== '' ? $cleaned : null;
    }

    private function trimDecimal(string $value): string
    {
        return rtrim(rtrim($value, '0'), '.');
    }
}
