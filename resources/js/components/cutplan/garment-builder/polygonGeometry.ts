import type { PatternPoint, PixelBoundingBox } from './types';

const EPSILON = 1e-6;

export function pointsAreEqual(
    a: PatternPoint,
    b: PatternPoint,
    tolerance = EPSILON,
): boolean {
    return Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance;
}

export function stripClosingDuplicate(points: PatternPoint[]): PatternPoint[] {
    if (
        points.length > 3 &&
        pointsAreEqual(points[0], points[points.length - 1], 0.01)
    ) {
        return points.slice(0, -1);
    }

    return points;
}

export function calculatePolygonArea(points: PatternPoint[]): number {
    const clean = stripClosingDuplicate(points);
    if (clean.length < 3) {
        return 0;
    }

    let sum = 0;
    for (let i = 0; i < clean.length; i += 1) {
        const next = clean[(i + 1) % clean.length];
        sum += clean[i].x * next.y - next.x * clean[i].y;
    }

    return Math.round((Math.abs(sum) / 2) * 100) / 100;
}

export function calculatePixelBounds(points: PatternPoint[]): PixelBoundingBox {
    if (points.length === 0) {
        return {
            width: 0,
            height: 0,
            min_x: 0,
            min_y: 0,
            max_x: 0,
            max_y: 0,
        };
    }

    let minX = points[0].x;
    let maxX = points[0].x;
    let minY = points[0].y;
    let maxY = points[0].y;

    for (const pt of points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
    }

    return {
        width: Math.round((maxX - minX) * 100) / 100,
        height: Math.round((maxY - minY) * 100) / 100,
        min_x: Math.round(minX * 100) / 100,
        min_y: Math.round(minY * 100) / 100,
        max_x: Math.round(maxX * 100) / 100,
        max_y: Math.round(maxY * 100) / 100,
    };
}

function orientation(
    p: PatternPoint,
    q: PatternPoint,
    r: PatternPoint,
): number {
    const val = (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
    if (Math.abs(val) < EPSILON) {
        return 0;
    }

    return val > 0 ? 1 : 2;
}

function onSegment(p: PatternPoint, q: PatternPoint, r: PatternPoint): boolean {
    return (
        q.x <= Math.max(p.x, r.x) + EPSILON &&
        q.x >= Math.min(p.x, r.x) - EPSILON &&
        q.y <= Math.max(p.y, r.y) + EPSILON &&
        q.y >= Math.min(p.y, r.y) - EPSILON
    );
}

function segmentsIntersect(
    p1: PatternPoint,
    q1: PatternPoint,
    p2: PatternPoint,
    q2: PatternPoint,
): boolean {
    const o1 = orientation(p1, q1, p2);
    const o2 = orientation(p1, q1, q2);
    const o3 = orientation(p2, q2, p1);
    const o4 = orientation(p2, q2, q1);

    if (o1 !== o2 && o3 !== o4) {
        return true;
    }
    if (o1 === 0 && onSegment(p1, p2, q1)) return true;
    if (o2 === 0 && onSegment(p1, q2, q1)) return true;
    if (o3 === 0 && onSegment(p2, p1, q2)) return true;
    if (o4 === 0 && onSegment(p2, q1, q2)) return true;

    return false;
}

export function findIntersectingEdges(points: PatternPoint[]): Set<number> {
    const clean = stripClosingDuplicate(points);
    const intersecting = new Set<number>();
    const n = clean.length;

    if (n < 4) {
        return intersecting;
    }

    for (let i = 0; i < n; i += 1) {
        const a1 = clean[i];
        const a2 = clean[(i + 1) % n];

        for (let j = i + 1; j < n; j += 1) {
            if (j === i || j === (i + 1) % n || (i === 0 && j === n - 1)) {
                continue;
            }

            const b1 = clean[j];
            const b2 = clean[(j + 1) % n];

            if (segmentsIntersect(a1, a2, b1, b2)) {
                intersecting.add(i);
                intersecting.add(j);
            }
        }
    }

    return intersecting;
}

export function hasSelfIntersection(points: PatternPoint[]): boolean {
    return findIntersectingEdges(points).size > 0;
}

export function validatePolygonGeometry(
    points: PatternPoint[],
    imageWidth?: number | null,
    imageHeight?: number | null,
): { valid: boolean; error: string | null } {
    const clean = stripClosingDuplicate(points);

    if (clean.length < 3) {
        return {
            valid: false,
            error: 'Polygon wajib memiliki minimal 3 titik sudut unik.',
        };
    }

    for (let i = 0; i < clean.length; i += 1) {
        const pt = clean[i];
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
            return {
                valid: false,
                error: `Titik #${i + 1} memiliki koordinat tidak valid.`,
            };
        }

        if (
            typeof imageWidth === 'number' &&
            typeof imageHeight === 'number' &&
            imageWidth > 0 &&
            imageHeight > 0
        ) {
            if (
                pt.x < 0 ||
                pt.y < 0 ||
                pt.x > imageWidth + 0.5 ||
                pt.y > imageHeight + 0.5
            ) {
                return {
                    valid: false,
                    error: `Titik #${i + 1} berada di luar batas gambar asli (${imageWidth} × ${imageHeight} px).`,
                };
            }
        }

        const next = clean[(i + 1) % clean.length];
        if (pointsAreEqual(pt, next, 0.01)) {
            return {
                valid: false,
                error: 'Polygon mengandung titik duplikat berurutan yang menyebabkan geometri degeneratif.',
            };
        }
    }

    const uniqueKeys = new Set(
        clean.map((p) => `${p.x.toFixed(3)}:${p.y.toFixed(3)}`),
    );
    if (uniqueKeys.size < 3) {
        return {
            valid: false,
            error: 'Polygon wajib memiliki minimal 3 titik unik.',
        };
    }

    if (calculatePolygonArea(clean) <= 0) {
        return {
            valid: false,
            error: 'Luas area polygon harus lebih besar dari nol.',
        };
    }

    if (hasSelfIntersection(clean)) {
        return {
            valid: false,
            error: 'Garis batas polygon tidak boleh saling berpotongan (self-intersection).',
        };
    }

    return { valid: true, error: null };
}

export function findClosestEdgeInsertionIndex(
    points: PatternPoint[],
    target: PatternPoint,
): {
    insertAfterIndex: number;
    projectedPoint: PatternPoint;
    distance: number;
} | null {
    if (points.length < 2) {
        return null;
    }

    let bestIndex = 0;
    let bestProjected: PatternPoint = { ...target };
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < points.length; i += 1) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lenSq = dx * dx + dy * dy;

        let t = 0.5;
        if (lenSq > EPSILON) {
            t = ((target.x - a.x) * dx + (target.y - a.y) * dy) / lenSq;
            t = Math.max(0.05, Math.min(0.95, t));
        }

        const projX = Math.round((a.x + t * dx) * 100) / 100;
        const projY = Math.round((a.y + t * dy) * 100) / 100;
        const dist = Math.hypot(target.x - projX, target.y - projY);

        if (dist < bestDistance) {
            bestDistance = dist;
            bestIndex = i;
            bestProjected = { x: projX, y: projY };
        }
    }

    return {
        insertAfterIndex: bestIndex,
        projectedPoint: bestProjected,
        distance: bestDistance,
    };
}
