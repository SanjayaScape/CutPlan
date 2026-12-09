<?php

use App\Support\PolygonGeometry;

test('polygon geometry detects and rejects self-intersecting bowtie polygons', function () {
    $bowtie = [
        ['x' => 100.0, 'y' => 100.0],
        ['x' => 400.0, 'y' => 400.0],
        ['x' => 400.0, 'y' => 100.0],
        ['x' => 100.0, 'y' => 400.0],
    ];

    expect(PolygonGeometry::hasSelfIntersection($bowtie))->toBeTrue();
    expect(fn () => PolygonGeometry::validate($bowtie))->toThrow(InvalidArgumentException::class);
});

test('polygon geometry strips closing duplicate vertex but rejects consecutive interior duplicates', function () {
    $closedTriangle = PolygonGeometry::validate([
        ['x' => 50, 'y' => 50],
        ['x' => 250, 'y' => 50],
        ['x' => 150, 'y' => 220],
        ['x' => 50, 'y' => 50],
    ]);

    expect($closedTriangle)->toHaveCount(3);
    expect(PolygonGeometry::hasSelfIntersection($closedTriangle))->toBeFalse();

    expect(fn () => PolygonGeometry::validate([
        ['x' => 50, 'y' => 50],
        ['x' => 250, 'y' => 50],
        ['x' => 250, 'y' => 50],
        ['x' => 150, 'y' => 220],
    ]))->toThrow(InvalidArgumentException::class);
});

test('polygon geometry accepts non-convex garment silhouettes and computes full bounds', function () {
    $tShirtSilhouette = [
        ['x' => 120, 'y' => 40],
        ['x' => 280, 'y' => 40],
        ['x' => 360, 'y' => 110],
        ['x' => 330, 'y' => 160],
        ['x' => 290, 'y' => 130],
        ['x' => 290, 'y' => 380],
        ['x' => 110, 'y' => 380],
        ['x' => 110, 'y' => 130],
        ['x' => 70, 'y' => 160],
        ['x' => 40, 'y' => 110],
    ];

    $validated = PolygonGeometry::validate($tShirtSilhouette);

    expect($validated)->toHaveCount(10);
    expect(PolygonGeometry::hasSelfIntersection($validated))->toBeFalse();
    expect(PolygonGeometry::calculateBounds($validated))->toBe([
        'width' => 320.0,
        'height' => 340.0,
        'min_x' => 40.0,
        'min_y' => 40.0,
        'max_x' => 360.0,
        'max_y' => 380.0,
    ]);
});
