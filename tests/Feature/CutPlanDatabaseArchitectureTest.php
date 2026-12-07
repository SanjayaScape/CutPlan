<?php

use App\Enums\ExportFormat;
use App\Enums\ExportStatus;
use App\Enums\FabricSourceType;
use App\Enums\FabricStatus;
use App\Enums\LayoutStatus;
use App\Enums\OptimizationJobStatus;
use App\Enums\ProjectStatus;
use App\Models\Export;
use App\Models\Fabric;
use App\Models\Layout;
use App\Models\LayoutPlacement;
use App\Models\OptimizationJob;
use App\Models\Pattern;
use App\Models\PatternBundle;
use App\Models\PatternBundleItem;
use App\Models\Project;
use App\Models\User;
use App\Services\OptimizationResultRecorder;
use Database\Seeders\SystemPatternSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;

uses(RefreshDatabase::class);

test('all core CutPlan tables and expected columns exist', function () {
    expect(Schema::hasColumns('users', [
        'id', 'name', 'email', 'email_verified_at', 'password', 'remember_token', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('projects', [
        'id', 'user_id', 'name', 'description', 'status', 'created_at', 'updated_at', 'deleted_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('fabrics', [
        'id', 'project_id', 'name', 'source_type', 'image_path', 'width', 'height', 'area',
        'polygon_data', 'grain_direction', 'status', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('patterns', [
        'id', 'user_id', 'name', 'description', 'image_path', 'polygon_data', 'width',
        'height', 'area', 'grain_direction', 'is_system', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('pattern_bundles', [
        'id', 'user_id', 'name', 'description', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('pattern_bundle_items', [
        'id', 'pattern_bundle_id', 'pattern_id', 'quantity', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('optimization_jobs', [
        'id', 'project_id', 'fabric_id', 'status', 'algorithm', 'configuration',
        'started_at', 'completed_at', 'error_message', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('layouts', [
        'id', 'optimization_job_id', 'name', 'utilization_percentage', 'used_area',
        'waste_area', 'layout_data', 'status', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('layout_placements', [
        'id', 'layout_id', 'pattern_id', 'quantity', 'position_x', 'position_y',
        'rotation', 'polygon_data', 'created_at', 'updated_at',
    ]))->toBeTrue();

    expect(Schema::hasColumns('exports', [
        'id', 'layout_id', 'user_id', 'format', 'file_path', 'status', 'created_at', 'updated_at',
    ]))->toBeTrue();
});

test('full CutPlan model relationship graph and boundary correction work cleanly', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create([
        'status' => ProjectStatus::Active,
    ]);

    $fabric = Fabric::factory()->photoUpload()->for($project)->create();
    expect($fabric->source_type)->toBe(FabricSourceType::PhotoUpload);
    expect($fabric->status)->toBe(FabricStatus::PendingReview);

    // Simulate user adjusting detected boundary polygon before confirmation
    $fabric->confirmBoundary([
        ['x' => 0, 'y' => 0],
        ['x' => 150, 'y' => 0],
        ['x' => 146, 'y' => 220],
        ['x' => 4, 'y' => 220],
    ]);
    expect($fabric->status)->toBe(FabricStatus::Confirmed);
    expect((float) $fabric->area)->toBeGreaterThan(30000.0);

    $systemPattern = Pattern::factory()->system()->create(['name' => 'Collar Block']);
    $customPattern = Pattern::factory()->for($user)->create(['name' => 'Atelier Cuff']);

    $bundle = PatternBundle::factory()->for($user)->create(['name' => 'Summer Shirt Set']);
    $bundle->patterns()->attach($systemPattern->id, ['quantity' => 2]);
    $bundle->patterns()->attach($customPattern->id, ['quantity' => 4]);

    expect($bundle->patterns)->toHaveCount(2);
    expect($bundle->patterns->firstWhere('id', $customPattern->id)?->pivot->quantity)->toBe(4);

    $job = OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
        'status' => OptimizationJobStatus::Processing,
    ]);

    $recorder = new OptimizationResultRecorder;
    $layouts = $recorder->record($job, [
        [
            'name' => 'Alternative A',
            'utilization_percentage' => 86.25,
            'used_area' => 28000.00,
            'waste_area' => 4480.00,
            'layout_data' => ['seed' => 42],
            'status' => LayoutStatus::Selected,
            'placements' => [
                [
                    'pattern_id' => $systemPattern->id,
                    'quantity' => 2,
                    'position_x' => 10.0,
                    'position_y' => 12.5,
                    'rotation' => 90.0,
                    'polygon_data' => [
                        ['x' => 10, 'y' => 12.5],
                        ['x' => 55, 'y' => 12.5],
                        ['x' => 55, 'y' => 82.5],
                        ['x' => 10, 'y' => 82.5],
                    ],
                ],
                [
                    'pattern_id' => $customPattern->id,
                    'quantity' => 4,
                    'position_x' => 65.0,
                    'position_y' => 12.5,
                    'rotation' => 0.0,
                    'polygon_data' => [
                        ['x' => 65, 'y' => 12.5],
                        ['x' => 110, 'y' => 12.5],
                        ['x' => 110, 'y' => 82.5],
                        ['x' => 65, 'y' => 82.5],
                    ],
                ],
            ],
        ],
    ]);

    expect($layouts)->toHaveCount(1);
    $layout = $layouts->first();
    expect($job->fresh()?->status)->toBe(OptimizationJobStatus::Completed);
    expect($layout->placements)->toHaveCount(2);

    $export = Export::factory()->create([
        'layout_id' => $layout->id,
        'user_id' => $user->id,
        'format' => ExportFormat::Dxf,
        'status' => ExportStatus::Completed,
    ]);

    expect($user->projects)->toHaveCount(1);
    expect($user->patterns)->toHaveCount(1);
    expect($user->patternBundles)->toHaveCount(1);
    expect($user->exports)->toHaveCount(1);
    expect($project->fabrics)->toHaveCount(1);
    expect($project->optimizationJobs)->toHaveCount(1);
    expect($fabric->optimizationJobs)->toHaveCount(1);
    expect($job->layouts)->toHaveCount(1);
    expect($layout->exports)->toHaveCount(1);
    expect($customPattern->layoutPlacements)->toHaveCount(1);
    expect($export->layout->is($layout))->toBeTrue();
});

test('ownership policies and cross-tenant boundaries isolate user data', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();

    $project = Project::factory()->for($owner)->create();
    $fabric = Fabric::factory()->confirmed()->for($project)->create();
    $otherProject = Project::factory()->for($otherUser)->create();
    $otherFabric = Fabric::factory()->confirmed()->for($otherProject)->create();

    $systemPattern = Pattern::factory()->system()->create();
    $privatePattern = Pattern::factory()->for($owner)->create();
    $otherPrivatePattern = Pattern::factory()->for($otherUser)->create();

    $bundle = PatternBundle::factory()->for($owner)->create();
    $job = OptimizationJob::factory()->completed()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
    ]);
    $layout = Layout::factory()->for($job, 'optimizationJob')->create();
    $export = Export::factory()->create([
        'layout_id' => $layout->id,
        'user_id' => $owner->id,
    ]);

    // Owner access allowed
    expect(Gate::forUser($owner)->allows('view', $project))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $fabric))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $bundle))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $job))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $layout))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $export))->toBeTrue();
    expect(Gate::forUser($owner)->allows('update', $privatePattern))->toBeTrue();

    // System pattern readable by everyone, editable by no regular user
    expect(Gate::forUser($otherUser)->allows('view', $systemPattern))->toBeTrue();
    expect(Gate::forUser($otherUser)->allows('update', $systemPattern))->toBeFalse();
    expect(Gate::forUser($owner)->allows('delete', $systemPattern))->toBeFalse();

    // Cross-user access denied
    expect(Gate::forUser($otherUser)->allows('view', $project))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('update', $fabric))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('createForProject', [Fabric::class, $project]))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('view', $privatePattern))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('view', $bundle))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('view', $job))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('view', $layout))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('view', $export))->toBeFalse();
    expect(Gate::forUser($otherUser)->allows('createForLayout', [Export::class, $layout]))->toBeFalse();

    // Cross-project/cross-owner relational integrity guards
    expect(fn () => OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $otherFabric->id,
    ]))->toThrow(InvalidArgumentException::class);

    expect(fn () => Export::factory()->create([
        'layout_id' => $layout->id,
        'user_id' => $otherUser->id,
    ]))->toThrow(InvalidArgumentException::class);

    expect(fn () => PatternBundleItem::factory()->create([
        'pattern_bundle_id' => $bundle->id,
        'pattern_id' => $otherPrivatePattern->id,
    ]))->toThrow(InvalidArgumentException::class);
});

test('foreign key restrict rules prevent accidental deletion and orphan records', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $fabric = Fabric::factory()->confirmed()->for($project)->create();
    $pattern = Pattern::factory()->for($user)->create();
    $bundle = PatternBundle::factory()->for($user)->create();
    $bundle->patterns()->attach($pattern->id, ['quantity' => 2]);

    $job = OptimizationJob::factory()->completed()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
    ]);
    $layout = Layout::factory()->for($job, 'optimizationJob')->create();
    LayoutPlacement::factory()->create([
        'layout_id' => $layout->id,
        'pattern_id' => $pattern->id,
    ]);
    Export::factory()->create([
        'layout_id' => $layout->id,
        'user_id' => $user->id,
    ]);

    // Hard deleting referenced entities must be restricted by foreign keys
    expect(fn () => $pattern->delete())->toThrow(QueryException::class);
    expect(fn () => $fabric->delete())->toThrow(QueryException::class);
    expect(fn () => $layout->delete())->toThrow(QueryException::class);
    expect(fn () => $job->delete())->toThrow(QueryException::class);
    expect(fn () => $user->delete())->toThrow(QueryException::class);

    // Soft deleting a project keeps child fabrics & jobs intact
    $project->delete();
    expect($project->trashed())->toBeTrue();
    expect(Fabric::query()->where('id', $fabric->id)->exists())->toBeTrue();
    expect(OptimizationJob::query()->where('id', $job->id)->exists())->toBeTrue();

    // Hard deleting even a soft-deleted project with children is restricted
    expect(fn () => $project->forceDelete())->toThrow(QueryException::class);

    // Deleting a bundle removes its bundle_items without deleting the Pattern itself
    $bundle->delete();
    expect(PatternBundleItem::query()->where('pattern_bundle_id', $bundle->id)->count())->toBe(0);
    expect(Pattern::query()->where('id', $pattern->id)->exists())->toBeTrue();
});

test('optimization result recorder rolls back entire transaction on invalid placement data', function () {
    $job = OptimizationJob::factory()->create([
        'status' => OptimizationJobStatus::Processing,
    ]);

    $recorder = new OptimizationResultRecorder;

    expect(fn () => $recorder->record($job, [
        [
            'name' => 'Rollback Layout',
            'utilization_percentage' => 75.00,
            'used_area' => 1000.00,
            'waste_area' => 300.00,
            'layout_data' => [],
            'placements' => [
                [
                    'pattern_id' => Pattern::factory()->system()->create()->id,
                    'quantity' => 1,
                    'position_x' => 0,
                    'position_y' => 0,
                    // Invalid 2-point polygon forces rollback
                    'polygon_data' => [['x' => 0, 'y' => 0], ['x' => 10, 'y' => 0]],
                ],
            ],
        ],
    ]))->toThrow(InvalidArgumentException::class);

    expect(Layout::query()->where('optimization_job_id', $job->id)->count())->toBe(0);
    expect($job->fresh()?->status)->toBe(OptimizationJobStatus::Processing);
});

test('system pattern seeder seeds system patterns idempotently', function () {
    $this->seed(SystemPatternSeeder::class);
    $firstCount = Pattern::query()->where('is_system', true)->count();

    expect($firstCount)->toBe(6);

    $this->seed(SystemPatternSeeder::class);
    $secondCount = Pattern::query()->where('is_system', true)->count();

    expect($secondCount)->toBe(6);
});
