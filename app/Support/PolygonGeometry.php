<?php

namespace App\Support;

use InvalidArgumentException;

class PolygonGeometry
{
    private const EPSILON = 1e-7;

    /**
     * Validate a 2D polygon payload of coordinate points.
     *
     * Enforces:
     * - At least 3 unique vertices
     * - Finite numeric coordinates
     * - Automatic removal of redundant closing duplicate vertex (last == first)
     * - Rejection of consecutive duplicate vertices
     * - Positive non-zero enclosed area
     * - No self-intersecting edges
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

        // Strip redundant closing point if the caller repeated the first vertex at the end
        if (count($normalized) > 3 && self::pointsAreEqual($normalized[0], $normalized[count($normalized) - 1])) {
            array_pop($normalized);
        }

        $count = count($normalized);
        for ($i = 0; $i < $count; $i++) {
            $next = $normalized[($i + 1) % $count];
            if (self::pointsAreEqual($normalized[$i], $next)) {
                throw new InvalidArgumentException(
                    'Polygon geometry contains consecutive duplicate vertices.',
                );
            }
        }

        $uniqueKeys = [];
        foreach ($normalized as $pt) {
            $uniqueKeys[$pt['x'].':'.$pt['y']] = true;
        }
        if (count($uniqueKeys) < 3) {
            throw new InvalidArgumentException(
                'Polygon geometry must contain at least 3 unique vertices.',
            );
        }

        if (self::calculateArea($normalized) <= 0.0) {
            throw new InvalidArgumentException(
                'Polygon geometry must enclose a non-zero positive area.',
            );
        }

        if (self::hasSelfIntersection($normalized)) {
            throw new InvalidArgumentException(
                'Polygon geometry must not self-intersect.',
            );
        }

        return $normalized;
    }

    /**
     * Check whether any non-adjacent edges of the closed polygon intersect.
     *
     * @param  list<array{x: float, y: float}>  $points
     */
    public static function hasSelfIntersection(array $points): bool
    {
        $n = count($points);
        if ($n < 4) {
            return false;
        }

        for ($i = 0; $i < $n; $i++) {
            $a1 = $points[$i];
            $a2 = $points[($i + 1) % $n];

            for ($j = $i + 1; $j < $n; $j++) {
                // Skip identical or adjacent edges sharing an endpoint
                if ($j === $i || $j === ($i + 1) % $n || ($i === 0 && $j === $n - 1)) {
                    continue;
                }

                $b1 = $points[$j];
                $b2 = $points[($j + 1) % $n];

                if (self::segmentsIntersect($a1, $a2, $b1, $b2)) {
                    return true;
                }
            }
        }

        return false;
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
     * Compute the axis-aligned bounding box width and height of a validated polygon.
     *
     * @param  list<array{x: float, y: float}>  $points
     * @return array{width: float, height: float}
     */
    public static function calculateBoundingBox(array $points): array
    {
        $bounds = self::calculateBounds($points);

        return [
            'width' => $bounds['width'],
            'height' => $bounds['height'],
        ];
    }

    /**
     * Compute the full axis-aligned bounding box coordinates and dimensions.
     *
     * @param  list<array{x: float, y: float}>  $points
     * @return array{width: float, height: float, min_x: float, min_y: float, max_x: float, max_y: float}
     */
    public static function calculateBounds(array $points): array
    {
        $xs = array_column($points, 'x');
        $ys = array_column($points, 'y');

        if ($xs === [] || $ys === []) {
            return [
                'width' => 0.0,
                'height' => 0.0,
                'min_x' => 0.0,
                'min_y' => 0.0,
                'max_x' => 0.0,
                'max_y' => 0.0,
            ];
        }

        $minX = min($xs);
        $maxX = max($xs);
        $minY = min($ys);
        $maxY = max($ys);

        return [
            'width' => round($maxX - $minX, 2),
            'height' => round($maxY - $minY, 2),
            'min_x' => round($minX, 2),
            'min_y' => round($minY, 2),
            'max_x' => round($maxX, 2),
            'max_y' => round($maxY, 2),
        ];
    }

    /**
     * @param  array{x: float, y: float}  $a
     * @param  array{x: float, y: float}  $b
     */
    private static function pointsAreEqual(array $a, array $b): bool
    {
        return abs($a['x'] - $b['x']) < self::EPSILON
            && abs($a['y'] - $b['y']) < self::EPSILON;
    }

    /**
     * @param  array{x: float, y: float}  $p1
     * @param  array{x: float, y: float}  $q1
     * @param  array{x: float, y: float}  $p2
     * @param  array{x: float, y: float}  $q2
     */
    private static function segmentsIntersect(array $p1, array $q1, array $p2, array $q2): bool
    {
        $o1 = self::orientation($p1, $q1, $p2);
        $o2 = self::orientation($p1, $q1, $q2);
        $o3 = self::orientation($p2, $q2, $p1);
        $o4 = self::orientation($p2, $q2, $q1);

        if ($o1 !== $o2 && $o3 !== $o4) {
            return true;
        }

        if ($o1 === 0 && self::onSegment($p1, $p2, $q1)) {
            return true;
        }
        if ($o2 === 0 && self::onSegment($p1, $q2, $q1)) {
            return true;
        }
        if ($o3 === 0 && self::onSegment($p2, $p1, $q2)) {
            return true;
        }
        if ($o4 === 0 && self::onSegment($p2, $q1, $q2)) {
            return true;
        }

        return false;
    }

    /**
     * @param  array{x: float, y: float}  $p
     * @param  array{x: float, y: float}  $q
     * @param  array{x: float, y: float}  $r
     */
    private static function orientation(array $p, array $q, array $r): int
    {
        $val = (($q['y'] - $p['y']) * ($r['x'] - $q['x']))
            - (($q['x'] - $p['x']) * ($r['y'] - $q['y']));

        if (abs($val) < self::EPSILON) {
            return 0;
        }

        return $val > 0.0 ? 1 : 2;
    }

    /**
     * @param  array{x: float, y: float}  $p
     * @param  array{x: float, y: float}  $q
     * @param  array{x: float, y: float}  $r
     */
    private static function onSegment(array $p, array $q, array $r): bool
    {
        return $q['x'] <= max($p['x'], $r['x']) + self::EPSILON
            && $q['x'] >= min($p['x'], $r['x']) - self::EPSILON
            && $q['y'] <= max($p['y'], $r['y']) + self::EPSILON
            && $q['y'] >= min($p['y'], $r['y']) - self::EPSILON;
    }
}
