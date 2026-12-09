<?php

namespace App\Http\Controllers;

use App\Enums\GrainDirection;
use App\Http\Requests\Dashboard\StoreDashboardPatternRequest;
use App\Models\Pattern;
use App\Models\PinnedPattern;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class DashboardPatternController extends Controller
{
    public function store(StoreDashboardPatternRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{name: string, category: string, subtitle?: string|null, piece_count?: int|null} $validated */
        $validated = $request->validated();

        $imagePath = null;
        if ($request->hasFile('preview_file')) {
            $stored = $request->file('preview_file')?->store('patterns', 'public');
            if (is_string($stored) && $stored !== '') {
                $imagePath = $stored;
            }
        }

        $subtitle = trim((string) ($validated['subtitle'] ?? ''));
        $description = "[category:{$validated['category']}]"
            .($subtitle !== '' ? ' '.$subtitle : ' Custom garment block added to your pattern library');

        $width = 48.00;
        $height = 68.00;

        Pattern::query()->create([
            'user_id' => $user->id,
            'name' => trim($validated['name']),
            'description' => $description,
            'image_path' => $imagePath,
            'polygon_data' => [
                ['x' => 6, 'y' => 4],
                ['x' => 42, 'y' => 4],
                ['x' => 48, 'y' => 18],
                ['x' => 44, 'y' => 68],
                ['x' => 4, 'y' => 68],
                ['x' => 0, 'y' => 18],
            ],
            'width' => $width,
            'height' => $height,
            'area' => 2976.00,
            'grain_direction' => GrainDirection::Vertical,
            'is_system' => false,
        ]);

        return back()->with('status', 'Custom pattern saved to your library.');
    }

    public function update(
        StoreDashboardPatternRequest $request,
        Pattern $pattern,
    ): RedirectResponse {
        Gate::forUser($request->user())->authorize('update', $pattern);

        /** @var array{name: string, category: string, subtitle?: string|null, piece_count?: int|null} $validated */
        $validated = $request->validated();

        $imagePath = $pattern->image_path;
        if ($request->hasFile('preview_file')) {
            $stored = $request->file('preview_file')?->store('patterns', 'public');
            if (is_string($stored) && $stored !== '') {
                if ($imagePath !== null && $imagePath !== '' && Storage::disk('public')->exists($imagePath)) {
                    Storage::disk('public')->delete($imagePath);
                }
                $imagePath = $stored;
            }
        }

        $subtitle = trim((string) ($validated['subtitle'] ?? ''));
        $description = "[category:{$validated['category']}]"
            .($subtitle !== '' ? ' '.$subtitle : ' Custom garment block added to your pattern library');

        $pattern->update([
            'name' => trim($validated['name']),
            'description' => $description,
            'image_path' => $imagePath,
        ]);

        return back()->with('status', 'Pattern updated.');
    }

    public function destroy(Request $request, Pattern $pattern): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('delete', $pattern);

        if (
            $pattern->layoutPlacements()->exists()
            || $pattern->bundleItems()->exists()
            || $pattern->garmentModelItems()->exists()
        ) {
            return back()->with(
                'error',
                'This pattern is referenced by an existing layout, garment model, or bundle and cannot be deleted.',
            );
        }

        $imagePath = $pattern->image_path;
        $patternKey = 'pattern-'.$pattern->id;
        $pattern->delete();

        PinnedPattern::query()
            ->where('user_id', $pattern->user_id)
            ->where('pattern_key', $patternKey)
            ->delete();

        if ($imagePath !== null && $imagePath !== '' && Storage::disk('public')->exists($imagePath)) {
            Storage::disk('public')->delete($imagePath);
        }

        return back()->with('status', 'Pattern removed from your library.');
    }

    public function togglePin(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{pattern_key: string} $validated */
        $validated = $request->validate([
            'pattern_key' => ['required', 'string', 'max:64', 'regex:/^(shirts|trousers|hoodies|jackets|pattern-\d+)$/'],
        ]);

        $patternKey = $validated['pattern_key'];

        if (str_starts_with($patternKey, 'pattern-')) {
            $patternId = (int) substr($patternKey, strlen('pattern-'));
            $pattern = Pattern::query()->findOrFail($patternId);

            if (! $pattern->isAccessibleBy($user)) {
                abort(403);
            }
        }

        $existing = PinnedPattern::query()
            ->where('user_id', $user->id)
            ->where('pattern_key', $patternKey)
            ->first();

        if ($existing !== null) {
            $existing->delete();
        } else {
            PinnedPattern::query()->create([
                'user_id' => $user->id,
                'pattern_key' => $patternKey,
            ]);
        }

        return back();
    }
}
