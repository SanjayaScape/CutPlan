import type { PlacedPatternPiece } from './patternCatalog';

type Point = [number, number];

const SIMULATOR_PIECE_POLYGONS: Record<string, Point[]> = {
    'shirt-front': [
        [10, 12],
        [76, 12],
        [128, 24],
        [150, 86],
        [142, 224],
        [76, 232],
        [10, 222],
    ],
    'shirt-back': [
        [48, 12],
        [122, 12],
        [160, 28],
        [166, 96],
        [154, 232],
        [85, 238],
        [16, 232],
        [4, 96],
        [10, 28],
    ],
    'shirt-sleeve-l': [
        [58, 12],
        [92, 14],
        [136, 74],
        [112, 204],
        [32, 204],
        [10, 72],
    ],
    'shirt-sleeve-r': [
        [52, 12],
        [88, 14],
        [132, 72],
        [110, 204],
        [30, 204],
        [6, 74],
    ],
    'shirt-collar': [
        [22, 10],
        [78, 20],
        [134, 10],
        [150, 48],
        [78, 38],
        [6, 48],
    ],
    'shirt-cuff': [
        [8, 10],
        [108, 10],
        [112, 36],
        [58, 41],
        [4, 36],
    ],
    'trousers-front-leg': [
        [22, 10],
        [106, 10],
        [118, 86],
        [102, 118],
        [94, 268],
        [36, 268],
        [16, 112],
        [14, 52],
    ],
    'trousers-back-leg': [
        [32, 8],
        [116, 14],
        [134, 92],
        [116, 132],
        [104, 276],
        [38, 276],
        [14, 120],
        [16, 48],
    ],
    'trousers-waistband': [
        [8, 18],
        [98, 7],
        [188, 18],
        [184, 42],
        [98, 30],
        [12, 42],
    ],
    'trousers-pocket': [
        [10, 10],
        [58, 10],
        [82, 54],
        [82, 98],
        [52, 115],
        [16, 108],
        [10, 72],
    ],
    'hoodie-front': [
        [52, 10],
        [132, 10],
        [172, 28],
        [176, 106],
        [166, 220],
        [18, 220],
        [8, 106],
        [12, 28],
    ],
    'hoodie-back': [
        [52, 10],
        [132, 10],
        [172, 28],
        [176, 108],
        [166, 226],
        [18, 226],
        [8, 108],
        [12, 28],
    ],
    'hoodie-sleeve': [
        [56, 8],
        [96, 8],
        [144, 64],
        [118, 210],
        [34, 210],
        [8, 64],
    ],
    'hoodie-hood': [
        [16, 22],
        [58, 8],
        [108, 20],
        [128, 66],
        [118, 116],
        [84, 152],
        [14, 146],
    ],
    'hoodie-pocket': [
        [32, 10],
        [118, 10],
        [138, 56],
        [132, 88],
        [18, 88],
        [12, 56],
    ],
};

function getTransformedPolygon(piece: PlacedPatternPiece): Point[] {
    const local: Point[] = SIMULATOR_PIECE_POLYGONS[piece.templateId] ?? [
        [0, 0],
        [piece.width, 0],
        [piece.width, piece.height],
        [0, piece.height],
    ];
    const cx = piece.width / 2;
    const cy = piece.height / 2;
    const rad = (piece.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return local.map(([lx, ly]) => {
        const dx = lx - cx;
        const dy = ly - cy;
        return [
            dx * cos - dy * sin + cx + piece.x,
            dx * sin + dy * cos + cy + piece.y,
        ];
    });
}

function getBounds(pts: Point[]) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of pts) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    }
    return { minX, minY, maxX, maxY };
}

function pointInPolygon(pt: Point, poly: Point[]): boolean {
    const [px, py] = pt;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        const intersect =
            yi > py !== yj > py &&
            px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
        if (intersect) inside = !inside;
    }
    return inside;
}

function orientation(a: Point, b: Point, c: Point): number {
    const val = (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1]);
    if (Math.abs(val) < 1e-6) return 0;
    return val > 0 ? 1 : 2;
}

function onSegment(a: Point, b: Point, c: Point): boolean {
    return (
        b[0] <= Math.max(a[0], c[0]) + 1e-6 &&
        b[0] >= Math.min(a[0], c[0]) - 1e-6 &&
        b[1] <= Math.max(a[1], c[1]) + 1e-6 &&
        b[1] >= Math.min(a[1], c[1]) - 1e-6
    );
}

function segmentsIntersect(
    p1: Point,
    q1: Point,
    p2: Point,
    q2: Point,
): boolean {
    const o1 = orientation(p1, q1, p2);
    const o2 = orientation(p1, q1, q2);
    const o3 = orientation(p2, q2, p1);
    const o4 = orientation(p2, q2, q1);
    if (o1 !== o2 && o3 !== o4) return true;
    if (o1 === 0 && onSegment(p1, p2, q1)) return true;
    if (o2 === 0 && onSegment(p1, q2, q1)) return true;
    if (o3 === 0 && onSegment(p2, p1, q2)) return true;
    if (o4 === 0 && onSegment(p2, q1, q2)) return true;
    return false;
}

function polygonsOverlap(polyA: Point[], polyB: Point[]): boolean {
    for (let i = 0; i < polyA.length; i++) {
        const a1 = polyA[i];
        const a2 = polyA[(i + 1) % polyA.length];
        for (let j = 0; j < polyB.length; j++) {
            const b1 = polyB[j];
            const b2 = polyB[(j + 1) % polyB.length];
            if (segmentsIntersect(a1, a2, b1, b2)) return true;
        }
    }
    return pointInPolygon(polyA[0], polyB) || pointInPolygon(polyB[0], polyA);
}

export function getOverlappingPieceIds(
    pieces: PlacedPatternPiece[],
): Set<string> {
    const overlapping = new Set<string>();
    const polys = pieces.map((piece) => {
        const pts = getTransformedPolygon(piece);
        return { id: piece.instanceId, pts, bounds: getBounds(pts) };
    });

    for (let i = 0; i < polys.length; i++) {
        for (let j = i + 1; j < polys.length; j++) {
            const a = polys[i];
            const b = polys[j];
            if (
                a.bounds.maxX < b.bounds.minX ||
                b.bounds.maxX < a.bounds.minX ||
                a.bounds.maxY < b.bounds.minY ||
                b.bounds.maxY < a.bounds.minY
            ) {
                continue;
            }
            if (polygonsOverlap(a.pts, b.pts)) {
                overlapping.add(a.id);
                overlapping.add(b.id);
            }
        }
    }

    return overlapping;
}
