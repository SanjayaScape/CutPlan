<?php

use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('workspace route requires verified jwt authentication and renders workspace inertia page', function () {
    $this->get('/workspace')->assertRedirect('/login');

    $user = User::factory()->create();
    $session = app(RefreshTokenService::class)->issueSession($user, Request::create('/login', 'POST'));
    $cookies = app(JwtCookieService::class);

    $response = $this->withUnencryptedCookies([
        $cookies->accessCookieName() => $session['access_token'],
        $cookies->refreshCookieName() => $session['refresh_token'],
    ])->get('/workspace');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page->component('workspace'));
    expect(route('workspace', [], false))->toBe('/workspace');
});
