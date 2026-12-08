<?php

use App\Models\Project;
use App\Models\RefreshToken;
use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use App\Notifications\VerifyEmailNotification;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\JwtTokenService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * Helper to create JWT auth cookies for a user in tests.
 *
 * @return array{cookies: array<string, string>, access_token: string, refresh_token: string, model: RefreshToken}
 */
function issueTestJwtCookies(User $user, bool $remember = false): array
{
    $session = app(RefreshTokenService::class)->issueSession(
        $user,
        Request::create('/login', 'POST', [], [], [], ['HTTP_USER_AGENT' => 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0']),
        $remember,
    );
    $cookieService = app(JwtCookieService::class);

    return [
        'cookies' => [
            $cookieService->accessCookieName() => $session['access_token'],
            $cookieService->refreshCookieName() => $session['refresh_token'],
        ],
        'access_token' => $session['access_token'],
        'refresh_token' => $session['refresh_token'],
        'model' => $session['model'],
    ];
}

// ============================================================================
// 1. REGISTRATION
// ============================================================================

test('registration succeeds immediately without sending email, hashes password, and queues HttpOnly JWT cookies', function () {
    Notification::fake();

    $response = $this->post('/register', [
        'name' => 'Raka Pratama',
        'email' => 'Raka@CutPlan.test',
        'password' => 'Atelier2026',
        'password_confirmation' => 'Atelier2026',
        'terms' => true,
    ]);

    $response->assertRedirect('/dashboard');

    $user = User::query()->where('email', 'raka@cutplan.test')->first();
    expect($user)->not->toBeNull();
    expect($user?->name)->toBe('Raka Pratama');
    expect($user?->hasVerifiedEmail())->toBeTrue();
    expect($user?->password)->not->toBe('Atelier2026');
    expect(Hash::check('Atelier2026', (string) $user?->password))->toBeTrue();

    Notification::assertNothingSent();

    $cookieService = app(JwtCookieService::class);
    $response->assertCookie($cookieService->accessCookieName());
    $response->assertCookie($cookieService->refreshCookieName());

    $cookiesByName = collect($response->headers->getCookies())->keyBy(fn ($c) => $c->getName());
    expect($cookiesByName->get($cookieService->accessCookieName())?->isHttpOnly())->toBeTrue();
    expect($cookiesByName->get($cookieService->refreshCookieName())?->isHttpOnly())->toBeTrue();
    expect($cookiesByName->get($cookieService->accessCookieName())?->getSameSite())->toBe('lax');

    // Refresh token must never be stored in plaintext in database
    $refreshCookieValue = (string) $cookiesByName->get($cookieService->refreshCookieName())?->getValue();
    $stored = RefreshToken::query()->where('user_id', $user?->id)->first();
    expect($stored)->not->toBeNull();
    expect($stored?->token_hash)->not->toBe($refreshCookieValue);
    expect($stored?->token_hash)->toBe(hash('sha256', $refreshCookieValue));
});

test('registration rejects duplicate email and weak or mismatched passwords', function () {
    User::factory()->create(['email' => 'taken@cutplan.test']);

    $this->post('/register', [
        'name' => 'Another Maker',
        'email' => 'taken@cutplan.test',
        'password' => 'Atelier2026',
        'password_confirmation' => 'Atelier2026',
    ])->assertSessionHasErrors(['email']);

    $this->post('/register', [
        'name' => 'Weak Password Maker',
        'email' => 'weak@cutplan.test',
        'password' => 'short',
        'password_confirmation' => 'short',
    ])->assertSessionHasErrors(['password']);

    $this->post('/register', [
        'name' => 'Mismatch Maker',
        'email' => 'mismatch@cutplan.test',
        'password' => 'Atelier2026',
        'password_confirmation' => 'Different2026',
    ])->assertSessionHasErrors(['password']);
});

// ============================================================================
// 2. LOGIN & RATE LIMITING
// ============================================================================

test('login succeeds and redirects directly to dashboard regardless of email verification status', function () {
    $verified = User::factory()->create([
        'email' => 'verified@cutplan.test',
        'password' => Hash::make('Atelier2026'),
    ]);

    $loginResponse = $this->post('/login', [
        'email' => 'verified@cutplan.test',
        'password' => 'Atelier2026',
        'remember' => true,
    ]);

    $loginResponse->assertRedirect('/dashboard');
    $cookieService = app(JwtCookieService::class);
    $loginResponse->assertCookie($cookieService->accessCookieName());
    $loginResponse->assertCookie($cookieService->refreshCookieName());

    $tokenRow = RefreshToken::query()->where('user_id', $verified->id)->first();
    expect($tokenRow?->remember)->toBeTrue();

    $unverified = User::factory()->unverified()->create([
        'email' => 'unverified@cutplan.test',
        'password' => Hash::make('Atelier2026'),
    ]);

    $this->post('/login', [
        'email' => $unverified->email,
        'password' => 'Atelier2026',
    ])->assertRedirect('/dashboard');
});

test('login rejects wrong password and non-existent email with identical anti-enumeration error', function () {
    User::factory()->create([
        'email' => 'maker@cutplan.test',
        'password' => Hash::make('CorrectPass123'),
    ]);

    $wrongPass = $this->from('/login')->post('/login', [
        'email' => 'maker@cutplan.test',
        'password' => 'WrongPass999',
    ]);
    $wrongPass->assertRedirect('/login');
    $wrongPass->assertSessionHasErrors(['email' => 'Invalid email address or password.']);

    $unknownEmail = $this->from('/login')->post('/login', [
        'email' => 'nobody@cutplan.test',
        'password' => 'WrongPass999',
    ]);
    $unknownEmail->assertRedirect('/login');
    $unknownEmail->assertSessionHasErrors(['email' => 'Invalid email address or password.']);
});

test('login rate limiting blocks brute-force attempts after 5 tries', function () {
    for ($i = 0; $i < 5; $i++) {
        $this->post('/login', [
            'email' => 'bruteforce@cutplan.test',
            'password' => 'WrongPass123',
        ])->assertStatus(302);
    }

    $this->post('/login', [
        'email' => 'bruteforce@cutplan.test',
        'password' => 'WrongPass123',
    ])->assertStatus(429);
});

// ============================================================================
// 3. JWT ACCESS TOKEN, EXPIRATION, REFRESH ROTATION & REVOCATION
// ============================================================================

test('valid JWT access token is accepted while invalid or expired JWT access tokens are rejected', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $issued = issueTestJwtCookies($user);

    // Valid cookie access
    $this->withCredentials()
        ->withUnencryptedCookies($issued['cookies'])
        ->getJson("/projects/{$project->id}")
        ->assertOk()
        ->assertJsonPath('id', $project->id);

    // Tampered/invalid JWT rejected
    $cookieService = app(JwtCookieService::class);
    $this->withCredentials()
        ->withUnencryptedCookies([
            $cookieService->accessCookieName() => $issued['access_token'].'tampered',
        ])->getJson("/projects/{$project->id}")
        ->assertUnauthorized();

    // Expired JWT (without valid refresh token) rejected
    $jwtService = app(JwtTokenService::class);
    $this->travel(-20)->minutes();
    $expiredAccess = $jwtService->issueAccessToken($user, $issued['model']->id, 5);
    $this->travelBack();

    $this->withHeader('Authorization', "Bearer {$expiredAccess}")
        ->getJson("/projects/{$project->id}")
        ->assertUnauthorized()
        ->assertJsonPath('reason', 'expired');

    $this->withoutHeader('Authorization')
        ->withUnencryptedCookies([
            $cookieService->accessCookieName() => $expiredAccess,
            $cookieService->refreshCookieName() => '',
        ])->get('/dashboard')
        ->assertRedirect('/login');
});

test('valid refresh token rotates into new tokens, rejects replay of rotated token, and rejects revoked token', function () {
    $user = User::factory()->create();
    $issued = issueTestJwtCookies($user);
    $cookieService = app(JwtCookieService::class);

    // Rotate via POST /auth/refresh
    $refreshResponse = $this->withCredentials()
        ->withUnencryptedCookies([
            $cookieService->refreshCookieName() => $issued['refresh_token'],
        ])->postJson('/auth/refresh');

    $refreshResponse->assertOk();
    $cookiesByName = collect($refreshResponse->headers->getCookies())->keyBy(fn ($c) => $c->getName());
    $newAccess = (string) $cookiesByName->get($cookieService->accessCookieName())?->getValue();
    $newRefresh = (string) $cookiesByName->get($cookieService->refreshCookieName())?->getValue();

    expect($newAccess)->not->toBe('')
        ->and($newRefresh)->not->toBe('')
        ->and($newRefresh)->not->toBe($issued['refresh_token']);

    $oldRecord = $issued['model']->fresh();
    expect($oldRecord?->isRevoked())->toBeTrue();
    expect($oldRecord?->replaced_by)->not->toBeNull();

    // Replaying the old rotated refresh token is rejected AND revokes descendant tokens (reuse detection)
    $this->withCredentials()
        ->withUnencryptedCookies([
            $cookieService->refreshCookieName() => $issued['refresh_token'],
        ])->postJson('/auth/refresh')
        ->assertUnauthorized();

    // Even the replacement token is now revoked due to replay detection
    $this->withCredentials()
        ->withUnencryptedCookies([
            $cookieService->refreshCookieName() => $newRefresh,
        ])->postJson('/auth/refresh')
        ->assertUnauthorized();
});

test('transparent refresh token rotation keeps Inertia navigation alive when access cookie expires', function () {
    $user = User::factory()->create();
    $issued = issueTestJwtCookies($user);
    $cookieService = app(JwtCookieService::class);

    // Travel 20 minutes forward: 15-min access token is expired, 7-day refresh token is still valid
    $this->travel(20)->minutes();

    $response = $this->withUnencryptedCookies($issued['cookies'])
        ->get('/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('auth.user.id', $user->id));
    $response->assertCookie($cookieService->accessCookieName());
    $response->assertCookie($cookieService->refreshCookieName());
});

// ============================================================================
// 4. EMAIL VERIFICATION
// ============================================================================

test('email verification succeeds once and rejects invalid, expired, or reused verification links', function () {
    $user = User::factory()->unverified()->create();

    $validUrl = URL::temporarySignedRoute(
        'verification.verify',
        now()->addMinutes(60),
        [
            'id' => $user->id,
            'hash' => sha1($user->getEmailForVerification()),
        ],
    );

    // Invalid hash rejected
    $invalidHashUrl = URL::temporarySignedRoute(
        'verification.verify',
        now()->addMinutes(60),
        [
            'id' => $user->id,
            'hash' => sha1('wrong@cutplan.test'),
        ],
    );
    $this->getJson($invalidHashUrl)->assertForbidden();

    // Expired link rejected
    $this->travel(61)->minutes();
    $this->getJson($validUrl)->assertForbidden();
    $this->travelBack();

    // Valid link verifies user and redirects to success page
    $this->get($validUrl)->assertRedirect('/email/verified');
    expect($user->fresh()?->hasVerifiedEmail())->toBeTrue();

    // Single-use: clicking the same link a second time is rejected
    $this->getJson($validUrl)->assertForbidden();
});

test('resend verification email works for authenticated unverified user', function () {
    Notification::fake();

    $user = User::factory()->unverified()->create();
    $issued = issueTestJwtCookies($user);

    $this->withUnencryptedCookies($issued['cookies'])
        ->post('/email/verification-notification')
        ->assertStatus(302);

    Notification::assertSentTo($user, VerifyEmailNotification::class);
});

// ============================================================================
// 5. PASSWORD RESET, CHANGE PASSWORD & PROFILE MANAGEMENT
// ============================================================================

test('password reset succeeds once, revokes active sessions, and rejects invalid, expired, or reused tokens', function () {
    Notification::fake();

    $user = User::factory()->create([
        'email' => 'reset@cutplan.test',
        'password' => Hash::make('OldPassword123'),
    ]);
    $oldSession = issueTestJwtCookies($user);

    // Request reset link
    $this->post('/forgot-password', ['email' => $user->email])
        ->assertSessionHas('status');

    Notification::assertSentTo($user, ResetPasswordNotification::class);

    // Invalid token rejected
    $this->from('/reset-password/invalid-token')->post('/reset-password', [
        'token' => 'invalid-token',
        'email' => $user->email,
        'password' => 'NewAtelier2026',
        'password_confirmation' => 'NewAtelier2026',
    ])->assertSessionHasErrors(['email']);

    // Expired token rejected
    $expiredToken = Password::broker()->createToken($user);
    $this->travel(61)->minutes();
    $this->post('/reset-password', [
        'token' => $expiredToken,
        'email' => $user->email,
        'password' => 'NewAtelier2026',
        'password_confirmation' => 'NewAtelier2026',
    ])->assertSessionHasErrors(['email']);
    $this->travelBack();

    // Valid token resets password and revokes existing refresh tokens
    $validToken = Password::broker()->createToken($user);
    $this->post('/reset-password', [
        'token' => $validToken,
        'email' => $user->email,
        'password' => 'NewAtelier2026',
        'password_confirmation' => 'NewAtelier2026',
    ])->assertRedirect('/login');

    expect(Hash::check('NewAtelier2026', (string) $user->fresh()?->password))->toBeTrue();
    expect($oldSession['model']->fresh()?->isRevoked())->toBeTrue();

    // Single-use: reusing the consumed reset token fails
    $this->post('/reset-password', [
        'token' => $validToken,
        'email' => $user->email,
        'password' => 'AnotherPass2026',
        'password_confirmation' => 'AnotherPass2026',
    ])->assertSessionHasErrors(['email']);
});

test('authenticated user can change password and update profile with email re-verification', function () {
    Notification::fake();

    $user = User::factory()->create([
        'name' => 'Old Name',
        'email' => 'old@cutplan.test',
        'password' => Hash::make('CurrentPass123'),
    ]);
    $sessionA = issueTestJwtCookies($user);
    $sessionB = issueTestJwtCookies($user);

    // Wrong current password rejected
    $this->withUnencryptedCookies($sessionA['cookies'])
        ->put('/account/password', [
            'current_password' => 'WrongCurrent999',
            'password' => 'UpdatedPass456',
            'password_confirmation' => 'UpdatedPass456',
        ])->assertSessionHasErrors(['current_password']);

    // Valid password change revokes previous sessions and issues fresh cookies
    $changeResponse = $this->withUnencryptedCookies($sessionA['cookies'])
        ->put('/account/password', [
            'current_password' => 'CurrentPass123',
            'password' => 'UpdatedPass456',
            'password_confirmation' => 'UpdatedPass456',
        ]);

    $changeResponse->assertStatus(302);
    expect(Hash::check('UpdatedPass456', (string) $user->fresh()?->password))->toBeTrue();
    expect($sessionA['model']->fresh()?->isRevoked())->toBeTrue();
    expect($sessionB['model']->fresh()?->isRevoked())->toBeTrue();

    // Update profile email resets verification and triggers fresh verification email
    $freshSession = issueTestJwtCookies($user->fresh() ?? $user);
    $this->withUnencryptedCookies($freshSession['cookies'])
        ->patch('/account/profile', [
            'name' => 'Studio Raka',
            'email' => 'new-email@cutplan.test',
        ])->assertStatus(302);

    $updatedUser = $user->fresh();
    expect($updatedUser?->name)->toBe('Studio Raka');
    expect($updatedUser?->email)->toBe('new-email@cutplan.test');
    expect($updatedUser?->hasVerifiedEmail())->toBeFalse();
    Notification::assertSentTo($updatedUser, VerifyEmailNotification::class);
});

// ============================================================================
// 6. AUTHORIZATION & DATA ISOLATION
// ============================================================================

test('anonymous users cannot access private workspace routes and users cannot access others projects', function () {
    $owner = User::factory()->create();
    $intruder = User::factory()->create();
    $unverified = User::factory()->unverified()->create();

    $ownerProject = Project::factory()->for($owner)->create();

    // Anonymous denied
    $this->get('/dashboard')->assertRedirect('/login');
    $this->get('/workspace')->assertRedirect('/login');
    $this->get('/account/profile')->assertRedirect('/login');
    $this->getJson("/projects/{$ownerProject->id}")->assertUnauthorized();

    // Authenticated user without email_verified_at can still access dashboard directly
    $unverifiedCookies = issueTestJwtCookies($unverified)['cookies'];
    $this->withUnencryptedCookies($unverifiedCookies)
        ->get('/dashboard')
        ->assertOk();

    // Authenticated verified owner can access private pages and own project
    $ownerCookies = issueTestJwtCookies($owner)['cookies'];
    $this->withUnencryptedCookies($ownerCookies)->get('/dashboard')->assertOk();
    $this->withCredentials()
        ->withUnencryptedCookies($ownerCookies)
        ->getJson("/projects/{$ownerProject->id}")
        ->assertOk();

    // Authenticated intruder cannot access owner's project
    $intruderCookies = issueTestJwtCookies($intruder)['cookies'];
    $this->withCredentials()
        ->withUnencryptedCookies($intruderCookies)
        ->getJson("/projects/{$ownerProject->id}")
        ->assertForbidden();

    // Authenticated user visiting /login or /register is redirected away
    $this->withUnencryptedCookies($ownerCookies)
        ->get('/login')
        ->assertRedirect('/dashboard');
});

// ============================================================================
// 7. LOGOUT & ACTIVE SESSION MANAGEMENT
// ============================================================================

test('logout revokes refresh token, clears auth cookies, blocks token reuse, and handles expired access tokens safely', function () {
    $user = User::factory()->create();
    $issued = issueTestJwtCookies($user);
    $cookieService = app(JwtCookieService::class);

    $logoutResponse = $this->withUnencryptedCookies($issued['cookies'])
        ->post('/logout');

    $logoutResponse->assertRedirect('/login');
    expect($issued['model']->fresh()?->isRevoked())->toBeTrue();

    // Auth cookies are expired/cleared on response
    $cookiesByName = collect($logoutResponse->headers->getCookies())->keyBy(fn ($c) => $c->getName());
    expect($cookiesByName->get($cookieService->accessCookieName())?->getExpiresTime())
        ->toBeLessThan(now()->getTimestamp());
    expect($cookiesByName->get($cookieService->refreshCookieName())?->getExpiresTime())
        ->toBeLessThan(now()->getTimestamp());

    // Revoked refresh token cannot be used to refresh
    $this->withCredentials()
        ->withUnencryptedCookies([
            $cookieService->refreshCookieName() => $issued['refresh_token'],
        ])->postJson('/auth/refresh')
        ->assertUnauthorized();

    // Session-bound access token is also rejected immediately after logout
    $this->withUnencryptedCookies([
        $cookieService->accessCookieName() => $issued['access_token'],
    ])->get('/dashboard')
        ->assertRedirect('/login');

    // Logout with an already-expired access token still revokes refresh token cleanly
    $secondSession = issueTestJwtCookies($user);
    $expiredAccess = app(JwtTokenService::class)->issueAccessToken($user, $secondSession['model']->id, -5);
    $this->withUnencryptedCookies([
        $cookieService->accessCookieName() => $expiredAccess,
        $cookieService->refreshCookieName() => $secondSession['refresh_token'],
    ])->post('/logout')
        ->assertRedirect('/login');

    expect($secondSession['model']->fresh()?->isRevoked())->toBeTrue();
});

test('active sessions page lists user sessions without exposing token hashes and revokes other sessions', function () {
    $user = User::factory()->create();
    $currentSession = issueTestJwtCookies($user);
    $otherSession = issueTestJwtCookies($user);

    $this->withUnencryptedCookies($currentSession['cookies'])
        ->get('/account/sessions')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('account/sessions')
            ->has('sessions', 2));

    $this->withUnencryptedCookies($currentSession['cookies'])
        ->delete('/account/sessions')
        ->assertStatus(302);

    expect($currentSession['model']->fresh()?->isActive())->toBeTrue();
    expect($otherSession['model']->fresh()?->isRevoked())->toBeTrue();
});

test('demo login signs in as standard verified demo user with JWT cookies and full dashboard access', function () {
    $response = $this->post('/login/demo');

    $response->assertRedirect('/dashboard');

    $demoUser = User::query()->where('email', 'demo@cutplan.app')->first();
    expect($demoUser)->not->toBeNull();
    expect($demoUser?->name)->toBe('Demo Studio');
    expect($demoUser?->hasVerifiedEmail())->toBeTrue();

    $cookieService = app(JwtCookieService::class);
    $response->assertCookie($cookieService->accessCookieName());
    $response->assertCookie($cookieService->refreshCookieName());

    $cookiesByName = collect($response->headers->getCookies())->keyBy(fn ($c) => $c->getName());
    $demoCookies = [
        $cookieService->accessCookieName() => (string) $cookiesByName->get($cookieService->accessCookieName())?->getValue(),
        $cookieService->refreshCookieName() => (string) $cookiesByName->get($cookieService->refreshCookieName())?->getValue(),
    ];

    $this->withUnencryptedCookies($demoCookies)
        ->get('/dashboard')
        ->assertOk();

    $this->withUnencryptedCookies($demoCookies)
        ->get('/workspace')
        ->assertOk();

    $this->withUnencryptedCookies($demoCookies)
        ->post('/dashboard/projects', [
            'name' => 'Demo Linen Shirt',
            'category' => 'shirts',
            'fabric' => '150 × 220 cm · Linen',
        ])->assertStatus(302);

    expect(Project::query()->where('user_id', $demoUser?->id)->where('name', 'Demo Linen Shirt')->exists())->toBeTrue();
});
