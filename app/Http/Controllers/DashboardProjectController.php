<?php

namespace App\Http\Controllers;

use App\Enums\FabricSourceType;
use App\Enums\FabricStatus;
use App\Enums\GrainDirection;
use App\Enums\ProjectStatus;
use App\Http\Requests\Dashboard\StoreDashboardProjectRequest;
use App\Http\Requests\Dashboard\UpdateDashboardProjectRequest;
use App\Models\Fabric;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class DashboardProjectController extends Controller
{
    public function store(StoreDashboardProjectRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var array{name: string, category: string, fabric?: string|null} $validated */
        $validated = $request->validated();

        $fabricSpec = trim((string) ($validated['fabric'] ?? ''));
        $parsedFabric = $this->parseFabricSpec($fabricSpec);

        DB::transaction(function () use ($user, $validated, $parsedFabric): void {
            $project = Project::query()->create([
                'user_id' => $user->id,
                'name' => trim($validated['name']),
                'description' => "[category:{$validated['category']}]",
                'status' => ProjectStatus::Draft,
                'is_pinned' => false,
            ]);

            $w = $parsedFabric['width'];
            $h = $parsedFabric['height'];

            Fabric::query()->create([
                'project_id' => $project->id,
                'name' => $parsedFabric['name'],
                'source_type' => FabricSourceType::ManualPolygon,
                'image_path' => null,
                'width' => $w,
                'height' => $h,
                'area' => round($w * $h, 2),
                'polygon_data' => [
                    ['x' => 0, 'y' => 0],
                    ['x' => $w, 'y' => 0],
                    ['x' => $w, 'y' => $h],
                    ['x' => 0, 'y' => $h],
                ],
                'grain_direction' => GrainDirection::Vertical,
                'status' => FabricStatus::Confirmed,
            ]);
        });

        return back()->with('status', 'Project created and saved to your workspace.');
    }

    public function update(
        UpdateDashboardProjectRequest $request,
        Project $project,
    ): RedirectResponse {
        Gate::forUser($request->user())->authorize('update', $project);

        /** @var array{name: string} $validated */
        $validated = $request->validated();

        $project->update([
            'name' => trim($validated['name']),
        ]);

        return back()->with('status', 'Project renamed.');
    }

    public function togglePin(Request $request, Project $project): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('update', $project);

        $project->timestamps = false;
        $project->is_pinned = ! $project->is_pinned;
        $project->save();

        return back();
    }

    public function destroy(Request $request, Project $project): RedirectResponse
    {
        Gate::forUser($request->user())->authorize('delete', $project);

        $project->delete();

        return back()->with('status', 'Project removed from your workspace.');
    }

    /**
     * Parse human-entered fabric spec like "150 × 220 cm · Cotton Poplin" into structured values.
     *
     * @return array{width: float, height: float, name: string}
     */
    private function parseFabricSpec(string $raw): array
    {
        $width = 150.0;
        $height = 220.0;
        $name = 'Standard Roll';

        if (preg_match('/(\d+(?:\.\d+)?)\s*(?:x|×)\s*(\d+(?:\.\d+)?)/iu', $raw, $matches) === 1) {
            $width = max(10.0, (float) $matches[1]);
            $height = max(10.0, (float) $matches[2]);
        }

        if (str_contains($raw, '·')) {
            $parts = explode('·', $raw, 2);
            $candidate = trim($parts[1] ?? '');
            if ($candidate !== '') {
                $name = $candidate;
            }
        } elseif ($raw !== '' && preg_match('/[a-zA-Z]{3,}/', $raw) === 1) {
            $cleaned = trim((string) preg_replace('/\d+(?:\.\d+)?\s*(?:x|×)\s*\d+(?:\.\d+)?\s*(?:cm|mm|m)?/iu', '', $raw));
            if ($cleaned !== '') {
                $name = $cleaned;
            }
        }

        return [
            'width' => round($width, 2),
            'height' => round($height, 2),
            'name' => mb_substr($name, 0, 150),
        ];
    }
}
