<?php

use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guest auth routes render expected inertia pages', function (string $routeName, string $url, string $component) {
    $response = $this->get($url);

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page->component($component));
    expect(route($routeName, [], false))->toBe($url);
})->with([
    'login' => ['login', '/login', 'login'],
    'register' => ['register', '/register', 'register'],
    'forgot-password' => ['password.request', '/forgot-password', 'forgot-password'],
]);

test('dashboard route requires verified jwt authentication and renders inertia page', function () {
    $this->get('/dashboard')->assertRedirect('/login');

    $user = User::factory()->create();
    $session = app(RefreshTokenService::class)->issueSession($user, Request::create('/login', 'POST'));
    $cookies = app(JwtCookieService::class);

    $response = $this->withUnencryptedCookies([
        $cookies->accessCookieName() => $session['access_token'],
        $cookies->refreshCookieName() => $session['refresh_token'],
    ])->get('/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page->component('dashboard'));
    expect(route('dashboard', [], false))->toBe('/dashboard');
});
