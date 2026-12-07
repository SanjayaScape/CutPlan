<?php

namespace App\Support;

use InvalidArgumentException;

class PolygonGeometry
{
    /**
     * Validate a 2D polygon payload of coordinate points.
     *
     * Accepts points formatted as ['x' => float, 'y' => float] or [float, float].
     *
     * @param  array<int, mixed>  $points
     * @return list<array{x: float, y: float}>
     */
    public static function validate(array $points): array
    {
        if (count($points) < 3) {
            throw new InvalidArgumentException(
                'Polygon geometry must contain at least 3 coordinate points.',
            );
        }

        $normalized = [];

        foreach ($points as $index => $point) {
            if (! is_array($point)) {
                throw new InvalidArgumentException(
                    "Polygon point at index {$index} must be an array of coordinates.",
                );
            }

            $x = $point['x'] ?? $point[0] ?? null;
            $y = $point['y'] ?? $point[1] ?? null;

            if (! is_numeric($x) || ! is_numeric($y)) {
                throw new InvalidArgumentException(
                    "Polygon point at index {$index} must have numeric x and y coordinates.",
                );
            }

            $fx = (float) $x;
            $fy = (float) $y;

            if (! is_finite($fx) || ! is_finite($fy)) {
                throw new InvalidArgumentException(
                    "Polygon point at index {$index} must contain finite coordinates.",
                );
            }

            $normalized[] = [
                'x' => round($fx, 4),
                'y' => round($fy, 4),
            ];
        }

        if (self::calculateArea($normalized) <= 0.0) {
            throw new InvalidArgumentException(
                'Polygon geometry must enclose a non-zero positive area.',
            );
        }

        return $normalized;
    }

    /**
     * Calculate the polygon area using the shoelace formula.
     *
     * @param  list<array{x: float, y: float}>  $points
     */
    public static function calculateArea(array $points): float
    {
        $count = count($points);
        if ($count < 3) {
            return 0.0;
        }

        $sum = 0.0;
        for ($i = 0; $i < $count; $i++) {
            $j = ($i + 1) % $count;
            $sum += ($points[$i]['x'] * $points[$j]['y']) - ($points[$j]['x'] * $points[$i]['y']);
        }

        return round(abs($sum) / 2.0, 2);
    }

    /**
     * Compute the axis-aligned bounding box dimensions of a validated polygon.
     *
     * @param  list<array{x: float, y: float}>  $points
     * @return array{width: float, height: float}
     */
    public static function calculateBoundingBox(array $points): array
    {
        $xs = array_column($points, 'x');
        $ys = array_column($points, 'y');

        if ($xs === [] || $ys === []) {
            return ['width' => 0.0, 'height' => 0.0];
        }

        return [
            'width' => round(max($xs) - min($xs), 2),
            'height' => round(max($ys) - min($ys), 2),
        ];
    }
}
