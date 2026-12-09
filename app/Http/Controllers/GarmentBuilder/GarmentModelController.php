<?php

namespace App\Http\Controllers\GarmentBuilder;

use App\Http\Controllers\Controller;
use App\Http\Requests\GarmentBuilder\StoreGarmentModelRequest;
use App\Models\GarmentModel;
use App\Models\User;
use App\Services\GarmentModelPresenter;
use App\Services\GarmentModelService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class GarmentModelController extends Controller
{
    public function __construct(
        private readonly GarmentModelService $service,
        private readonly GarmentModelPresenter $presenter,
    ) {}

    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $search = trim((string) $request->query('search', ''));
        $statusFilter = strtolower(trim((string) $request->query('status', 'all')));
        if (! in_array($statusFilter, ['all', 'draft', 'ready'], true)) {
            $statusFilter = 'all';
        }

        $allModels = GarmentModel::query()
            ->ownedBy($user)
            ->with(['patterns'])
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();

        $totalModels = $allModels->count();
        $readyModels = 0;
        $draftModels = 0;
        $totalPatterns = 0;

        $visibleModels = [];

        foreach ($allModels as $garmentModel) {
            $summary = $this->presenter->presentModelSummary($garmentModel);

            if ($summary['status'] === 'ready') {
                $readyModels++;
            } else {
                $draftModels++;
            }
            $totalPatterns += $summary['pattern_count'];

            if ($statusFilter !== 'all' && $summary['status'] !== $statusFilter) {
                continue;
            }

            if ($search !== '') {
                $haystack = strtolower(
                    $garmentModel->name.' '.($garmentModel->description ?? '').' '.($garmentModel->category ?? ''),
                );
                if (! str_contains($haystack, strtolower($search))) {
                    continue;
                }
            }

            $visibleModels[] = $summary;
        }

        return Inertia::render('garment-models/index', [
            'models' => $visibleModels,
            'stats' => [
                'total_models' => $totalModels,
                'ready_models' => $readyModels,
                'draft_models' => $draftModels,
                'total_patterns' => $totalPatterns,
            ],
            'filters' => [
                'search' => $search,
                'status' => $statusFilter,
            ],
        ]);
    }

    public function store(StoreGarmentModelRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{name: string, description?: string|null, category?: string|null} $validated */
        $validated = $request->validated();

        $garmentModel = $this->service->createModel($user, $validated);

        return to_route('garment-models.show', ['garmentModel' => $garmentModel->id])
            ->with('status', "Garment model \"{$garmentModel->name}\" berhasil dibuat.");
    }

    public function show(Request $request, GarmentModel $garmentModel): Response
    {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('view', $garmentModel);

        $synced = $this->service->syncReadinessStatus($garmentModel);
        $detail = $this->presenter->presentModelDetail($synced);

        return Inertia::render('garment-models/show', [
            'model' => $detail['model'],
            'patterns' => $detail['patterns'],
            'hasActiveJobs' => $detail['has_active_jobs'],
            'reusablePatterns' => $this->presenter->presentReusablePatterns($user),
            'uploadLimits' => [
                'max_upload_kb' => (int) config('pattern_processing.max_upload_kb', 10240),
                'max_files_per_batch' => (int) config('pattern_processing.max_files_per_batch', 20),
                'allowed_extensions' => ['png', 'jpg', 'jpeg'],
            ],
        ]);
    }

    public function update(StoreGarmentModelRequest $request, GarmentModel $garmentModel): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('update', $garmentModel);

        /** @var array{name: string, description?: string|null, category?: string|null} $validated */
        $validated = $request->validated();

        $this->service->updateModel($garmentModel, $validated);

        return back()->with('status', 'Informasi garment model berhasil diperbarui.');
    }

    public function destroy(Request $request, GarmentModel $garmentModel): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('delete', $garmentModel);

        $name = $garmentModel->name;
        $this->service->deleteModel($garmentModel);

        return to_route('garment-models.index')
            ->with('status', "Garment model \"{$name}\" berhasil dihapus.");
    }
}
