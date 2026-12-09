<?php

namespace App\Http\Controllers\GarmentBuilder;

use App\Http\Controllers\Controller;
use App\Http\Requests\GarmentBuilder\CopyPatternRequest;
use App\Http\Requests\GarmentBuilder\UpdatePatternConfigurationRequest;
use App\Http\Requests\GarmentBuilder\UploadGarmentPatternsRequest;
use App\Models\GarmentModel;
use App\Models\Pattern;
use App\Models\User;
use App\Services\GarmentModelPresenter;
use App\Services\GarmentModelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class GarmentPatternController extends Controller
{
    public function __construct(
        private readonly GarmentModelService $service,
        private readonly GarmentModelPresenter $presenter,
    ) {}

    public function upload(
        UploadGarmentPatternsRequest $request,
        GarmentModel $garmentModel,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('update', $garmentModel);

        $rawFiles = $request->file('files', []);
        $files = is_array($rawFiles) ? array_values($rawFiles) : [$rawFiles];

        $result = $this->service->uploadPatterns($user, $garmentModel, $files);

        if ($result['uploaded'] === []) {
            $messages = array_map(
                static fn (array $item): string => "{$item['filename']}: {$item['error']}",
                $result['failures'],
            );

            throw ValidationException::withMessages([
                'files' => $messages !== [] ? $messages : ['Tidak ada file gambar valid yang dapat diunggah.'],
            ]);
        }

        $uploadedCount = count($result['uploaded']);
        $failedCount = count($result['failures']);

        $redirect = back()->with(
            'status',
            $failedCount > 0
                ? "{$uploadedCount} pattern berhasil diunggah ke antrean deteksi ({$failedCount} file ditolak)."
                : "{$uploadedCount} gambar pattern berhasil diunggah dan sedang diproses.",
        );

        if ($failedCount > 0) {
            $redirect->with('upload_failures', $result['failures']);
        }

        return $redirect;
    }

    public function status(Request $request, GarmentModel $garmentModel): JsonResponse
    {
        Gate::forUser($request->user())->authorize('view', $garmentModel);

        $synced = $this->service->syncReadinessStatus($garmentModel);
        $detail = $this->presenter->presentModelDetail($synced);

        return response()->json([
            'model' => $detail['model'],
            'patterns' => $detail['patterns'],
            'has_active_jobs' => $detail['has_active_jobs'],
        ]);
    }

    public function copy(
        CopyPatternRequest $request,
        GarmentModel $garmentModel,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('update', $garmentModel);

        /** @var array{source_pattern_id: int, quantity?: int|null} $validated */
        $validated = $request->validated();

        $sourcePattern = Pattern::query()->findOrFail($validated['source_pattern_id']);
        Gate::forUser($user)->authorize('update', $sourcePattern);

        try {
            $copied = $this->service->copyPatternToModel(
                $user,
                $sourcePattern,
                $garmentModel,
                $validated['quantity'] ?? null,
            );
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'source_pattern_id' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', "Pattern \"{$copied->name}\" berhasil disalin sebagai salinan independen.");
    }

    public function updateConfig(
        UpdatePatternConfigurationRequest $request,
        GarmentModel $garmentModel,
        Pattern $pattern,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('update', $garmentModel);
        Gate::forUser($user)->authorize('update', $pattern);

        if (! $garmentModel->patterns()->whereKey($pattern->id)->exists()) {
            abort(404);
        }

        /** @var array{name: string, quantity: int, rotation_rules: array<string, mixed>, grain_direction?: string|null} $validated */
        $validated = $request->validated();

        try {
            $this->service->updatePatternConfiguration($garmentModel, $pattern, $validated);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'rotation_rules' => $exception->getMessage(),
            ]);
        }

        return back()->with('status', 'Konfigurasi pattern berhasil disimpan.');
    }

    public function destroy(
        Request $request,
        GarmentModel $garmentModel,
        Pattern $pattern,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();
        Gate::forUser($user)->authorize('update', $garmentModel);
        Gate::forUser($user)->authorize('delete', $pattern);

        if (! $garmentModel->patterns()->whereKey($pattern->id)->exists()) {
            abort(404);
        }

        $name = $pattern->name;
        $this->service->removePatternFromModel($garmentModel, $pattern, true);

        return back()->with('status', "Pattern \"{$name}\" dihapus dari garment model.");
    }
}
