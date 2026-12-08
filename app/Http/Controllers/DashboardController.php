<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\DashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboardService,
    ) {}

    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $rawPeriod = $request->query('period');
        $period = $this->dashboardService->normalizePeriod(is_string($rawPeriod) ? $rawPeriod : null);

        try {
            $stats = $this->dashboardService->getOverviewStatistics($user);
            $utilizationChart = $this->dashboardService->getUtilizationChart($user, $period);
            $projects = $this->dashboardService->getUserProjects($user);
            $patternLibrary = $this->dashboardService->getPatternLibrary($user);

            return Inertia::render('dashboard', [
                'stats' => $stats,
                'utilizationChart' => $utilizationChart,
                'projects' => $projects,
                'patternLibrary' => $patternLibrary,
                'dashboardError' => null,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return Inertia::render('dashboard', [
                'stats' => [
                    'total_projects' => 0,
                    'projects_by_status' => [
                        'draft' => 0,
                        'active' => 0,
                        'completed' => 0,
                        'archived' => 0,
                    ],
                    'total_fabrics' => 0,
                    'average_utilization' => null,
                    'total_optimizations' => 0,
                    'optimizations_by_status' => [
                        'pending' => 0,
                        'processing' => 0,
                        'completed' => 0,
                        'failed' => 0,
                    ],
                ],
                'utilizationChart' => [
                    'period' => $period,
                    'points' => [],
                ],
                'projects' => [],
                'patternLibrary' => [],
                'dashboardError' => 'Unable to load your workspace data right now. Please refresh the page shortly.',
            ]);
        }
    }
}
