import type {
    AutoArrangeOptions,
    ConflictSummary,
    PieceConflictInfo,
    RotationConstraint,
    WorkspacePiece,
} from './types';

type Point = [number, number];

export function getTransformedPolygon(piece: WorkspacePiece): Point[] {
    const cx = piece.width / 2;
    const cy = piece.height / 2;
    const rad = (piece.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return piece.polygon.map(([lx, ly]) => {
        const dx = lx - cx;
        const dy = ly - cy;
        const rx = dx * cos - dy * sin + cx + piece.x;
        const ry = dx * sin + dy * cos + cy + piece.y;
        return [rx, ry];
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
        if (intersect) {
            inside = !inside;
        }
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
            if (segmentsIntersect(a1, a2, b1, b2)) {
                return true;
            }
        }
    }
    if (pointInPolygon(polyA[0], polyB) || pointInPolygon(polyB[0], polyA)) {
        return true;
    }
    return false;
}

function pointToSegmentDist(p: Point, a: Point, b: Point): number {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        return Math.hypot(p[0] - a[0], p[1] - a[1]);
    }
    const t = Math.max(
        0,
        Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq),
    );
    const projX = a[0] + t * dx;
    const projY = a[1] + t * dy;
    return Math.hypot(p[0] - projX, p[1] - projY);
}

function polygonMinDistance(polyA: Point[], polyB: Point[]): number {
    let minDist = Infinity;
    for (const p of polyA) {
        for (let j = 0; j < polyB.length; j++) {
            const d = pointToSegmentDist(
                p,
                polyB[j],
                polyB[(j + 1) % polyB.length],
            );
            if (d < minDist) minDist = d;
        }
    }
    for (const p of polyB) {
        for (let i = 0; i < polyA.length; i++) {
            const d = pointToSegmentDist(
                p,
                polyA[i],
                polyA[(i + 1) % polyA.length],
            );
            if (d < minDist) minDist = d;
        }
    }
    return minDist;
}

export function computeCanvasConflicts(
    pieces: WorkspacePiece[],
    canvasWidth: number,
    canvasHeight: number,
    edgeMarginSvg: number,
    minSpacingSvg: number,
): ConflictSummary {
    const pieceConflicts: Record<string, PieceConflictInfo> = {};
    for (const piece of pieces) {
        pieceConflicts[piece.instanceId] = {
            overlap: false,
            spacing: false,
            outOfBounds: false,
            hasConflict: false,
        };
    }

    const polys = pieces.map((piece) => {
        const pts = getTransformedPolygon(piece);
        return { piece, pts, bounds: getBounds(pts) };
    });

    // 1. Boundary & edge margin check
    const minXLimit = Math.max(0, edgeMarginSvg);
    const minYLimit = Math.max(0, edgeMarginSvg);
    const maxXLimit = Math.max(minXLimit + 1, canvasWidth - edgeMarginSvg);
    const maxYLimit = Math.max(minYLimit + 1, canvasHeight - edgeMarginSvg);

    let outOfBoundsCount = 0;
    for (const { piece, bounds } of polys) {
        if (
            bounds.minX < minXLimit - 0.5 ||
            bounds.minY < minYLimit - 0.5 ||
            bounds.maxX > maxXLimit + 0.5 ||
            bounds.maxY > maxYLimit + 0.5
        ) {
            pieceConflicts[piece.instanceId].outOfBounds = true;
            outOfBoundsCount += 1;
        }
    }

    // 2. Pairwise overlap & minimum spacing checks
    let overlapPairs = 0;
    let spacingPairs = 0;

    for (let i = 0; i < polys.length; i++) {
        for (let j = i + 1; j < polys.length; j++) {
            const a = polys[i];
            const b = polys[j];

            // Broadphase AABB check inflated by minSpacingSvg
            const pad = Math.max(0, minSpacingSvg);
            if (
                a.bounds.maxX + pad < b.bounds.minX ||
                b.bounds.maxX + pad < a.bounds.minX ||
                a.bounds.maxY + pad < b.bounds.minY ||
                b.bounds.maxY + pad < a.bounds.minY
            ) {
                continue;
            }

            if (polygonsOverlap(a.pts, b.pts)) {
                pieceConflicts[a.piece.instanceId].overlap = true;
                pieceConflicts[b.piece.instanceId].overlap = true;
                overlapPairs += 1;
            } else if (minSpacingSvg > 0.5) {
                const dist = polygonMinDistance(a.pts, b.pts);
                if (dist < minSpacingSvg - 0.5) {
                    pieceConflicts[a.piece.instanceId].spacing = true;
                    pieceConflicts[b.piece.instanceId].spacing = true;
                    spacingPairs += 1;
                }
            }
        }
    }

    let totalConflictingPieces = 0;
    for (const id of Object.keys(pieceConflicts)) {
        const info = pieceConflicts[id];
        info.hasConflict = info.overlap || info.spacing || info.outOfBounds;
        if (info.hasConflict) {
            totalConflictingPieces += 1;
        }
    }

    return {
        pieceConflicts,
        overlapPairs,
        spacingPairs,
        outOfBoundsCount,
        totalConflictingPieces,
    };
}

function getAllowedCandidateRotations(
    pieceRule: RotationConstraint,
    globalRule: RotationConstraint,
    respectGrainline: boolean,
): number[] {
    const effective =
        pieceRule === 'locked' || globalRule === 'locked'
            ? 'locked'
            : pieceRule === 'grainline' ||
                globalRule === 'grainline' ||
                respectGrainline
              ? 'grainline'
              : pieceRule === '90deg' ||
                  globalRule === '90deg' ||
                  globalRule === 'any'
                ? '90deg'
                : '90deg';

    if (effective === 'locked') return [0];
    if (effective === 'grainline') return [0, 180];
    return [0, 90, 180, 270];
}

/**
 * Simulated shelf-based frontend arrangement heuristic for prototype demonstration.
 * Respects locked pieces, configured spacing, edge margins, and rotation constraints.
 */
export function generateAutoArrangeProposal(
    pieces: WorkspacePiece[],
    canvasWidth: number,
    canvasHeight: number,
    edgeMarginSvg: number,
    minSpacingSvg: number,
    options: AutoArrangeOptions,
): WorkspacePiece[] {
    const margin = options.respectBoundaries ? Math.max(0, edgeMarginSvg) : 0;
    const gap = Math.max(
        4,
        options.minSpacingOverride !== undefined
            ? options.minSpacingOverride
            : minSpacingSvg,
    );

    const lockedPieces = pieces.filter((p) => p.locked);
    const movablePieces = pieces
        .filter((p) => !p.locked)
        .sort((a, b) => b.height * b.width - a.height * a.width);

    const placed: WorkspacePiece[] = [...lockedPieces];
    const placedPolys = lockedPieces.map((p) => {
        const pts = getTransformedPolygon(p);
        return { pts, bounds: getBounds(pts) };
    });

    const usableMaxX = canvasWidth - margin;
    const usableMaxY = canvasHeight - margin;
    const step = 12;

    for (const piece of movablePieces) {
        const candidateAngles = getAllowedCandidateRotations(
            piece.allowedRotation,
            options.rotationRule,
            options.respectGrainline,
        );

        let chosen: WorkspacePiece | null = null;

        // Scan top-to-bottom, left-to-right for the earliest valid non-overlapping spot
        outer: for (let y = margin; y <= usableMaxY - 20; y += step) {
            for (let x = margin; x <= usableMaxX - 20; x += step) {
                for (const angle of candidateAngles) {
                    const candidate: WorkspacePiece = {
                        ...piece,
                        x: Math.round(x),
                        y: Math.round(y),
                        rotation: angle,
                    };
                    const pts = getTransformedPolygon(candidate);
                    const bounds = getBounds(pts);

                    // Normalize offset if rotation shifted bounding box above/left of (x, y)
                    const shiftX =
                        bounds.minX < margin ? margin - bounds.minX : 0;
                    const shiftY =
                        bounds.minY < margin ? margin - bounds.minY : 0;
                    if (shiftX !== 0 || shiftY !== 0) {
                        candidate.x = Math.round(candidate.x + shiftX);
                        candidate.y = Math.round(candidate.y + shiftY);
                    }

                    const finalPts =
                        shiftX !== 0 || shiftY !== 0
                            ? getTransformedPolygon(candidate)
                            : pts;
                    const finalBounds =
                        shiftX !== 0 || shiftY !== 0
                            ? getBounds(finalPts)
                            : bounds;

                    if (
                        options.respectBoundaries &&
                        (finalBounds.maxX > usableMaxX ||
                            finalBounds.maxY > usableMaxY)
                    ) {
                        continue;
                    }

                    let collides = false;
                    for (const existing of placedPolys) {
                        if (
                            finalBounds.maxX + gap < existing.bounds.minX ||
                            existing.bounds.maxX + gap < finalBounds.minX ||
                            finalBounds.maxY + gap < existing.bounds.minY ||
                            existing.bounds.maxY + gap < finalBounds.minY
                        ) {
                            continue;
                        }
                        if (polygonsOverlap(finalPts, existing.pts)) {
                            collides = true;
                            break;
                        }
                        if (
                            gap > 0 &&
                            polygonMinDistance(finalPts, existing.pts) < gap
                        ) {
                            collides = true;
                            break;
                        }
                    }

                    if (!collides) {
                        chosen = candidate;
                        placedPolys.push({
                            pts: finalPts,
                            bounds: finalBounds,
                        });
                        break outer;
                    }
                }
            }
        }

        if (chosen) {
            placed.push(chosen);
        } else {
            // If fabric is too small to fit cleanly without conflict, keep near bottom-right so conflict detection highlights it honestly
            placed.push({
                ...piece,
                x: Math.max(
                    margin,
                    Math.round(canvasWidth - piece.width - margin),
                ),
                y: Math.max(
                    margin,
                    Math.round(canvasHeight - piece.height - margin),
                ),
                rotation: candidateAngles[0] ?? 0,
            });
        }
    }

    // Preserve original ordering by instanceId
    const byId = new Map(placed.map((p) => [p.instanceId, p]));
    return pieces.map((orig) => byId.get(orig.instanceId) ?? orig);
}
