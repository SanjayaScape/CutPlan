<?php

use App\Support\PolygonGeometry;

test('polygon geometry validates and normalizes polygon coordinate formats', function () {
    $fromTuples = PolygonGeometry::validate([
        [0, 0],
        [100, 0],
        [100, 50],
        [0, 50],
    ]);

    expect($fromTuples)->toBe([
        ['x' => 0.0, 'y' => 0.0],
        ['x' => 100.0, 'y' => 0.0],
        ['x' => 100.0, 'y' => 50.0],
        ['x' => 0.0, 'y' => 50.0],
    ]);
    expect(PolygonGeometry::calculateArea($fromTuples))->toBe(5000.0);
    expect(PolygonGeometry::calculateBoundingBox($fromTuples))->toBe([
        'width' => 100.0,
        'height' => 50.0,
    ]);
});

test('polygon geometry rejects fewer than three points or zero-area polygons', function () {
    expect(fn () => PolygonGeometry::validate([
        ['x' => 0, 'y' => 0],
        ['x' => 10, 'y' => 10],
    ]))->toThrow(InvalidArgumentException::class);

    expect(fn () => PolygonGeometry::validate([
        ['x' => 0, 'y' => 0],
        ['x' => 50, 'y' => 0],
        ['x' => 100, 'y' => 0],
    ]))->toThrow(InvalidArgumentException::class);
});
