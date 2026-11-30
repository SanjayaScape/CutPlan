<?php

use Inertia\Testing\AssertableInertia as Assert;

test('auth routes render expected inertia pages', function (string $routeName, string $url, string $component) {
    $response = $this->get($url);

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page->component($component));
    expect(route($routeName, [], false))->toBe($url);
})->with([
    'login' => ['login', '/login', 'login'],
    'register' => ['register', '/register', 'register'],
    'forgot-password' => ['password.request', '/forgot-password', 'forgot-password'],
    'dashboard' => ['dashboard', '/dashboard', 'dashboard'],
]);
