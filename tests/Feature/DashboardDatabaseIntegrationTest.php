<?php

use App\Enums\LayoutStatus;
use App\Enums\OptimizationJobStatus;
use App\Enums\ProjectStatus;
use App\Models\Fabric;
use App\Models\Layout;
use App\Models\LayoutPlacement;
use App\Models\OptimizationJob;
use App\Models\Pattern;
use App\Models\Project;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Database\Seeders\SystemPatternSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * @return array<string, string>
 */
function dashboardAuthCookies(User $user): array
{
    $session = app(RefreshTokenService::class)->issueSession(
        $user,
        Request::create('/login', 'POST'),
    );
    $cookieService = app(JwtCookieService::class);

    return [
        $cookieService->accessCookieName() => $session['access_token'],
        $cookieService->refreshCookieName() => $session['refresh_token'],
    ];
}

test('dashboard computes accurate overview statistics without double counting fabrics or failed jobs', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();

    $draftProject = Project::factory()->for($user)->create(['status' => ProjectStatus::Draft]);
    $activeProject = Project::factory()->for($user)->create(['status' => ProjectStatus::Active]);
    $deletedProject = Project::factory()->for($user)->create(['status' => ProjectStatus::Completed]);
    $deletedProject->delete();

    // Another user's project + completed layout with 99% utilization (must never leak)
    $otherProject = Project::factory()->for($otherUser)->create(['status' => ProjectStatus::Completed]);
    $otherFabric = Fabric::factory()->confirmed()->for($otherProject)->create();
    $otherJob = OptimizationJob::factory()->completed()->create([
        'project_id' => $otherProject->id,
        'fabric_id' => $otherFabric->id,
    ]);
    Layout::factory()->for($otherJob, 'optimizationJob')->create([
        'utilization_percentage' => 99.00,
    ]);

    // User fabrics: 1 fabric on draftProject, 1 shared fabric used by 3 jobs on activeProject
    Fabric::factory()->confirmed()->for($draftProject)->create();
    $sharedFabric = Fabric::factory()->confirmed()->for($activeProject)->create();
    Fabric::factory()->confirmed()->for($deletedProject)->create(); // soft-deleted project fabric excluded

    // Job 1: Completed -> two valid layouts (80.00% and 90.00%) + one archived layout (10.00% excluded)
    $completedJob = OptimizationJob::factory()->completed()->create([
        'project_id' => $activeProject->id,
        'fabric_id' => $sharedFabric->id,
    ]);
    Layout::factory()->for($completedJob, 'optimizationJob')->create([
        'utilization_percentage' => 80.00,
        'status' => LayoutStatus::Ready,
    ]);
    Layout::factory()->for($completedJob, 'optimizationJob')->create([
        'utilization_percentage' => 90.00,
        'status' => LayoutStatus::Selected,
    ]);
    Layout::factory()->for($completedJob, 'optimizationJob')->create([
        'utilization_percentage' => 10.00,
        'status' => LayoutStatus::Archived,
    ]);

    // Job 2: Failed (even if a draft layout row exists, failed jobs must be excluded from average utilization)
    $failedJob = OptimizationJob::factory()->failed()->create([
        'project_id' => $activeProject->id,
        'fabric_id' => $sharedFabric->id,
    ]);
    Layout::factory()->for($failedJob, 'optimizationJob')->create([
        'utilization_percentage' => 25.00,
    ]);

    // Job 3: Pending
    OptimizationJob::factory()->create([
        'project_id' => $activeProject->id,
        'fabric_id' => $sharedFabric->id,
        'status' => OptimizationJobStatus::Pending,
    ]);

    $response = $this->withUnencryptedCookies(dashboardAuthCookies($user))
        ->get('/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('stats.total_projects', 2)
        ->where('stats.projects_by_status.draft', 1)
        ->where('stats.projects_by_status.active', 1)
        ->where('stats.projects_by_status.completed', 0)
        ->where('stats.total_fabrics', 2)
        ->where('stats.average_utilization', 85)
        ->where('stats.total_optimizations', 3)
        ->where('stats.optimizations_by_status.completed', 1)
        ->where('stats.optimizations_by_status.failed', 1)
        ->where('stats.optimizations_by_status.pending', 1)
        ->where('stats.optimizations_by_status.processing', 0));
});

test('dashboard handles empty user state cleanly with zero dummy project or utilization data', function () {
    $newUser = User::factory()->create();

    $response = $this->withUnencryptedCookies(dashboardAuthCookies($newUser))
        ->get('/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('stats.total_projects', 0)
        ->where('stats.total_fabrics', 0)
        ->where('stats.average_utilization', null)
        ->where('stats.total_optimizations', 0)
        ->where('projects', [])
        ->where('utilizationChart.points', [])
        ->where('dashboardError', null));
});

test('recent projects are scoped to owner, ordered by pin and recent activity, and mutations persist to database', function () {
    $this->seed(SystemPatternSeeder::class);

    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $cookies = dashboardAuthCookies($user);

    Project::factory()->for($otherUser)->create(['name' => 'Secret Competitor Plan']);

    $olderProject = Project::factory()->for($user)->create([
        'name' => 'Older Linen Plan',
        'updated_at' => now()->subDays(3),
    ]);
    $newerProject = Project::factory()->for($user)->create([
        'name' => 'Newer Denim Plan',
        'updated_at' => now()->subHour(),
    ]);
    $pinnedOldProject = Project::factory()->for($user)->pinned()->create([
        'name' => 'Pinned Studio Block',
        'updated_at' => now()->subDays(10),
    ]);

    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects', 3)
            ->where('projects.0.name', $pinnedOldProject->name)
            ->where('projects.1.name', $newerProject->name)
            ->where('projects.2.name', $olderProject->name)
            ->has('patternLibrary', 3)); // Shirts, Trousers, Hoodies from SystemPatternSeeder

    // Create project via dashboard endpoint (spoofed user_id must be ignored)
    $this->withUnencryptedCookies($cookies)
        ->post('/dashboard/projects', [
            'user_id' => $otherUser->id,
            'name' => 'Oxford Overshirt Plan',
            'category' => 'shirts',
            'fabric' => '148 × 230 cm · Oxford Cotton',
        ])->assertStatus(302);

    $created = Project::query()->where('name', 'Oxford Overshirt Plan')->first();
    expect($created)->not->toBeNull();
    expect($created?->user_id)->toBe($user->id);
    expect($created?->fabrics()->count())->toBe(1);
    expect((float) $created?->fabrics()->first()?->width)->toBe(148.0);

    // Rename, Pin, and Delete project
    $this->withUnencryptedCookies($cookies)
        ->patch("/dashboard/projects/{$olderProject->id}", [
            'name' => 'Renamed Linen Plan',
        ])->assertStatus(302);
    expect($olderProject->fresh()?->name)->toBe('Renamed Linen Plan');

    $this->withUnencryptedCookies($cookies)
        ->patch("/dashboard/projects/{$olderProject->id}/pin")
        ->assertStatus(302);
    expect($olderProject->fresh()?->is_pinned)->toBeTrue();

    $this->withUnencryptedCookies($cookies)
        ->delete("/dashboard/projects/{$olderProject->id}")
        ->assertStatus(302);
    expect($olderProject->fresh()?->trashed())->toBeTrue();

    // Add custom pattern from dashboard modal
    $this->withUnencryptedCookies($cookies)
        ->post('/dashboard/patterns', [
            'user_id' => $otherUser->id,
            'name' => 'Kimono Sleeve Block',
            'category' => 'custom',
            'subtitle' => 'Wide drop-shoulder sleeve',
            'piece_count' => 2,
        ])->assertStatus(302);

    $customPattern = Pattern::query()->where('name', 'Kimono Sleeve Block')->first();
    expect($customPattern)->not->toBeNull();
    expect($customPattern?->user_id)->toBe($user->id);
    expect($customPattern?->is_system)->toBeFalse();

    // Update custom pattern from dashboard
    $this->withUnencryptedCookies($cookies)
        ->patch("/dashboard/patterns/{$customPattern?->id}", [
            'name' => 'Updated Kimono Sleeve',
            'category' => 'shirts',
            'subtitle' => 'Updated sleeve block description',
        ])->assertStatus(302);

    $updatedPattern = $customPattern?->fresh();
    expect($updatedPattern?->name)->toBe('Updated Kimono Sleeve');
    expect($updatedPattern?->description)->toContain('[category:shirts]');

    // Other user and system pattern cannot be edited or deleted
    $systemPattern = Pattern::query()->where('is_system', true)->firstOrFail();
    $otherCookies = dashboardAuthCookies($otherUser);

    $this->withUnencryptedCookies($otherCookies)
        ->patch("/dashboard/patterns/{$customPattern?->id}", [
            'name' => 'Hijacked Pattern',
            'category' => 'custom',
        ])->assertForbidden();

    $this->withUnencryptedCookies($otherCookies)
        ->delete("/dashboard/patterns/{$customPattern?->id}")
        ->assertForbidden();

    $this->withUnencryptedCookies($cookies)
        ->delete("/dashboard/patterns/{$systemPattern->id}")
        ->assertForbidden();

    // Delete unused custom pattern
    $this->withUnencryptedCookies($cookies)
        ->delete("/dashboard/patterns/{$customPattern?->id}")
        ->assertStatus(302);

    expect(Pattern::query()->where('id', $customPattern?->id)->exists())->toBeFalse();
});

test('pattern library supports per-user pinning for system categories and custom patterns', function () {
    $this->seed(SystemPatternSeeder::class);

    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $cookies = dashboardAuthCookies($user);
    $otherCookies = dashboardAuthCookies($otherUser);

    $customPattern = Pattern::factory()->for($user)->create([
        'name' => 'Atelier Raglan Block',
    ]);

    // Pin system category "hoodies" and custom pattern
    $this->withUnencryptedCookies($cookies)
        ->patch('/dashboard/patterns/pin', ['pattern_key' => 'hoodies'])
        ->assertStatus(302);

    $this->withUnencryptedCookies($cookies)
        ->patch('/dashboard/patterns/pin', ['pattern_key' => "pattern-{$customPattern->id}"])
        ->assertStatus(302);

    // Pinned items appear first for owner
    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('patternLibrary.0.pinned', true)
            ->where('patternLibrary.1.pinned', true));

    // Other user cannot see owner's pins and cannot pin owner's private custom pattern
    $this->withUnencryptedCookies($otherCookies)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('patternLibrary.0.pinned', false));

    $this->withUnencryptedCookies($otherCookies)
        ->patch('/dashboard/patterns/pin', ['pattern_key' => "pattern-{$customPattern->id}"])
        ->assertForbidden();

    // Unpin toggles off cleanly
    $this->withUnencryptedCookies($cookies)
        ->patch('/dashboard/patterns/pin', ['pattern_key' => 'hoodies'])
        ->assertStatus(302);

    $this->withUnencryptedCookies($cookies)
        ->patch('/dashboard/patterns/pin', ['pattern_key' => "pattern-{$customPattern->id}"])
        ->assertStatus(302);

    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('patternLibrary.0.pinned', false));
});

test('utilization chart groups only completed optimizations by period and isolates user data', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();

    $project = Project::factory()->for($user)->create();
    $fabric = Fabric::factory()->confirmed()->for($project)->create();

    // Completed 2 days ago (within weekly, monthly, yearly)
    $recentJob = OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
        'status' => OptimizationJobStatus::Completed,
        'completed_at' => now()->subDays(2),
    ]);
    Layout::factory()->for($recentJob, 'optimizationJob')->create([
        'utilization_percentage' => 88.00,
    ]);

    // Completed 4 months ago (outside weekly & monthly, inside yearly)
    $olderMonthJob = OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
        'status' => OptimizationJobStatus::Completed,
        'completed_at' => now()->subMonths(4),
    ]);
    Layout::factory()->for($olderMonthJob, 'optimizationJob')->create([
        'utilization_percentage' => 76.00,
    ]);

    // Processing job today (must be excluded)
    $processingJob = OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
        'status' => OptimizationJobStatus::Processing,
    ]);
    Layout::factory()->for($processingJob, 'optimizationJob')->create([
        'utilization_percentage' => 50.00,
    ]);

    // Other user completed job today (must be excluded)
    $otherProject = Project::factory()->for($otherUser)->create();
    $otherFabric = Fabric::factory()->confirmed()->for($otherProject)->create();
    $otherJob = OptimizationJob::factory()->completed()->create([
        'project_id' => $otherProject->id,
        'fabric_id' => $otherFabric->id,
        'completed_at' => now()->subDay(),
    ]);
    Layout::factory()->for($otherJob, 'optimizationJob')->create([
        'utilization_percentage' => 95.00,
    ]);

    $cookies = dashboardAuthCookies($user);

    // Weekly period -> 1 bucket (88%)
    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard?period=weekly')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('utilizationChart.period', 'weekly')
            ->has('utilizationChart.points', 1)
            ->where('utilizationChart.points.0.average_utilization', 88));

    // Yearly period -> 2 monthly buckets (76% and 88%)
    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard?period=yearly')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('utilizationChart.period', 'yearly')
            ->has('utilizationChart.points', 2));
});

test('authorization prevents anonymous access and cross-user project mutations on dashboard', function () {
    $this->get('/dashboard')->assertRedirect('/login');

    $userA = User::factory()->create();
    $userB = User::factory()->create();
    $projectB = Project::factory()->for($userB)->create(['name' => 'User B Plan']);

    $cookiesA = dashboardAuthCookies($userA);

    $this->withUnencryptedCookies($cookiesA)
        ->patch("/dashboard/projects/{$projectB->id}", ['name' => 'Hijacked'])
        ->assertForbidden();

    $this->withUnencryptedCookies($cookiesA)
        ->patch("/dashboard/projects/{$projectB->id}/pin")
        ->assertForbidden();

    $this->withUnencryptedCookies($cookiesA)
        ->delete("/dashboard/projects/{$projectB->id}")
        ->assertForbidden();

    expect($projectB->fresh()?->name)->toBe('User B Plan');
    expect($projectB->fresh()?->trashed())->toBeFalse();
});

test('dashboard avoids N+1 queries when loading multiple projects, fabrics, layouts, and patterns', function () {
    $this->seed(SystemPatternSeeder::class);
    $user = User::factory()->create();
    $systemPattern = Pattern::query()->where('is_system', true)->firstOrFail();

    for ($i = 0; $i < 8; $i++) {
        $project = Project::factory()->for($user)->create();
        $fabric = Fabric::factory()->confirmed()->for($project)->create();
        $job = OptimizationJob::factory()->completed()->create([
            'project_id' => $project->id,
            'fabric_id' => $fabric->id,
        ]);
        $layout = Layout::factory()->for($job, 'optimizationJob')->create();
        LayoutPlacement::factory()->create([
            'layout_id' => $layout->id,
            'pattern_id' => $systemPattern->id,
        ]);
    }

    $cookies = dashboardAuthCookies($user);

    DB::enableQueryLog();
    DB::flushQueryLog();

    $this->withUnencryptedCookies($cookies)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('projects', 8));

    $queryCount = count(DB::getQueryLog());
    DB::disableQueryLog();

    // Constant bounded query count (JWT session + user + 4 aggregate queries + eager-loaded project tree + patterns)
    expect($queryCount)->toBeLessThanOrEqual(15);
});
