<?php

use Inertia\Testing\AssertableInertia as Assert;

test('workspace route renders workspace inertia page', function () {
    $response = $this->get('/workspace');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page->component('workspace'));
    expect(route('workspace', [], false))->toBe('/workspace');
});
