<?php

namespace App\Http\Controllers\GarmentBuilder;

use App\Http\Controllers\Controller;
use App\Http\Requests\GarmentBuilder\CalibratePatternDimensionsRequest;
use App\Http\Requests\GarmentBuilder\UpdatePatternPolygonRequest;
use App\Models\GarmentModel;
use App\Models\GarmentModelPattern;
use App\Models\Pattern;
use App\Models\User;
use App\Services\GarmentModelPresenter;
use App\Services\GarmentModelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class PatternWorkspaceController extends Controller
{
    public function __construct(
        private readonly GarmentModelService $service,
        private readonly GarmentModelPresenter $presenter,
    ) {}

    public function edit(
        Request $request,
        GarmentModel $garmentModel,
        Pattern $pattern,
    ): Response {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('view', $garmentModel);
        Gate::forUser($user)->authorize('update', $pattern);

        $pivot = GarmentModelPattern::query()
            ->where('garment_model_id', $garmentModel->id)
            ->where('pattern_id', $pattern->id)
            ->first();

        if ($pivot === null) {
            abort(404);
        }

        $garmentModel->loadMissing(['patterns.latestDetectionJob']);
        $pattern->loadMissing(['latestDetectionJob']);

        $siblings = [];
        foreach ($garmentModel->patterns as $item) {
            $siblings[] = [
                'id' => $item->id,
                'name' => $item->name,
                'processing_status' => $item->processing_status->value,
                'is_confirmed' => (bool) $item->is_confirmed,
            ];
        }

        return Inertia::render('garment-models/pattern-editor', [
            'model' => $this->presenter->presentModelSummary($garmentModel),
            'pattern' => $this->presenter->presentPattern($pattern, $pivot),
            'siblingPatterns' => $siblings,
        ]);
    }

    public function status(Request $request, Pattern $pattern): JsonResponse
    {
        Gate::forUser($request->user())->authorize('view', $pattern);

        $pattern->loadMissing(['latestDetectionJob']);
        $pivot = $pattern->garmentModelItems()->latest('id')->first();

        return response()->json([
            'pattern' => $this->presenter->presentPattern($pattern, $pivot),
        ]);
    }

    public function updatePolygon(
        UpdatePatternPolygonRequest $request,
        Pattern $pattern,
    ): RedirectResponse {
        Gate::forUser($request->user())->authorize('update', $pattern);

        /** @var array{polygon_data: list<array{x: float|int|string, y: float|int|string}>} $validated */
        $validated = $request->validated();

        try {
            $this->service->updatePolygon($pattern, $validated['polygon_data']);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'polygon_data' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Geometri polygon berhasil disimpan.');
    }

    public function resetPolygon(Request $request, Pattern $pattern): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('update', $pattern);

        try {
            $this->service->resetPolygonToOriginal($pattern);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'polygon_data' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Polygon dikembalikan ke hasil deteksi awal OpenCV.');
    }

    public function calibrate(
        CalibratePatternDimensionsRequest $request,
        Pattern $pattern,
    ): RedirectResponse {
        Gate::forUser($request->user())->authorize('update', $pattern);

        /** @var array{axis: string, known_value: float|int|string, unit: string} $validated */
        $validated = $request->validated();

        try {
            $this->service->calibrateDimensions(
                $pattern,
                $validated['axis'],
                (float) $validated['known_value'],
                $validated['unit'],
            );
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'known_value' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Kalibrasi ukuran fisik pattern berhasil diterapkan.');
    }

    public function confirm(Request $request, Pattern $pattern): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('update', $pattern);

        try {
            $this->service->confirmPattern($pattern);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'confirm' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Pattern berhasil dikonfirmasi dan siap digunakan.');
    }

    public function retry(Request $request, Pattern $pattern): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('update', $pattern);

        try {
            $this->service->retryDetection($pattern);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'retry' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Deteksi kontur ulang telah dimasukkan ke antrean.');
    }
}
