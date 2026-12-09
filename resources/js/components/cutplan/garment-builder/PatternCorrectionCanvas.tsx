import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type MouseEvent,
    type WheelEvent,
} from 'react';
import {
    calculatePixelBounds,
    findClosestEdgeInsertionIndex,
    findIntersectingEdges,
    validatePolygonGeometry,
} from './polygonGeometry';
import type { EditorTool, PatternGeometry, PatternPoint } from './types';

interface PatternCorrectionCanvasProps {
    imageUrl: string | null;
    imageWidth: number;
    imageHeight: number;
    points: PatternGeometry;
    originalPoints: PatternGeometry | null;
    activeTool: EditorTool;
    selectedVertexIndex: number | null;
    showBoundingBox: boolean;
    zoom: number;
    pan: { x: number; y: number };
    fitTrigger: number;
    onZoomChange: (nextZoom: number) => void;
    onPanChange: (nextPan: { x: number; y: number }) => void;
    onSelectVertex: (index: number | null) => void;
    onPreviewPoints: (nextPoints: PatternGeometry) => void;
    onCommitPoints: (nextPoints: PatternGeometry) => void;
    onFinishRedrawTool: () => void;
}

export function PatternCorrectionCanvas({
    imageUrl,
    imageWidth,
    imageHeight,
    points,
    originalPoints,
    activeTool,
    selectedVertexIndex,
    showBoundingBox,
    zoom,
    pan,
    fitTrigger,
    onZoomChange,
    onPanChange,
    onSelectVertex,
    onPreviewPoints,
    onCommitPoints,
    onFinishRedrawTool,
}: PatternCorrectionCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const [draggingVertexIndex, setDraggingVertexIndex] = useState<
        number | null
    >(null);
    const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState(false);

    const [isPanning, setIsPanning] = useState(false);
    const panOriginRef = useRef<{
        startX: number;
        startY: number;
        panX: number;
        panY: number;
    } | null>(null);

    // Manual redraw ("Draw Polygon from Scratch") state
    const [draftPoints, setDraftPoints] = useState<PatternGeometry>([]);
    const [isDraftClosed, setIsDraftClosed] = useState(false);
    const [hoverImagePoint, setHoverImagePoint] = useState<PatternPoint | null>(
        null,
    );

    // Reset manual redraw draft whenever entering/leaving 'draw' tool
    useEffect(() => {
        if (activeTool !== 'draw') {
            setDraftPoints([]);
            setIsDraftClosed(false);
        }
    }, [activeTool]);

    const fitCanvasViewport = useCallback(() => {
        const el = containerRef.current;
        if (!el || imageWidth <= 0 || imageHeight <= 0) {
            return;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
            return;
        }

        const padding = 44;
        const availW = Math.max(120, rect.width - padding * 2);
        const availH = Math.max(120, rect.height - padding * 2);
        const nextZoom = Math.max(
            0.08,
            Math.min(4, Math.min(availW / imageWidth, availH / imageHeight)),
        );

        const nextPanX = (rect.width - imageWidth * nextZoom) / 2;
        const nextPanY = (rect.height - imageHeight * nextZoom) / 2;

        onZoomChange(nextZoom);
        onPanChange({ x: nextPanX, y: nextPanY });
    }, [imageHeight, imageWidth, onPanChange, onZoomChange]);

    useEffect(() => {
        fitCanvasViewport();
    }, [fitTrigger, fitCanvasViewport]);

    /**
     * Convert screen mouse coordinates directly into ORIGINAL IMAGE PIXEL coordinates
     * (origin top-left: 0..imageWidth, 0..imageHeight).
     */
    const clientToOriginalImagePoint = useCallback(
        (clientX: number, clientY: number, clamp = true): PatternPoint => {
            const el = containerRef.current;
            if (!el) {
                return { x: 0, y: 0 };
            }
            const rect = el.getBoundingClientRect();
            const rawX = (clientX - rect.left - pan.x) / zoom;
            const rawY = (clientY - rect.top - pan.y) / zoom;

            const x = clamp ? Math.min(imageWidth, Math.max(0, rawX)) : rawX;
            const y = clamp ? Math.min(imageHeight, Math.max(0, rawY)) : rawY;

            return {
                x: Math.round(x * 100) / 100,
                y: Math.round(y * 100) / 100,
            };
        },
        [imageHeight, imageWidth, pan.x, pan.y, zoom],
    );

    const activeDisplayPoints = activeTool === 'draw' ? draftPoints : points;

    const intersectingEdges = useMemo(
        () =>
            activeTool === 'draw' && !isDraftClosed
                ? new Set<number>()
                : findIntersectingEdges(activeDisplayPoints),
        [activeDisplayPoints, activeTool, isDraftClosed],
    );

    const pixelBounds = useMemo(
        () =>
            activeDisplayPoints.length >= 3
                ? calculatePixelBounds(activeDisplayPoints)
                : null,
        [activeDisplayPoints],
    );

    const edgeProjection = useMemo(() => {
        if (
            activeTool !== 'add' ||
            hoverImagePoint === null ||
            points.length < 2
        ) {
            return null;
        }
        return findClosestEdgeInsertionIndex(points, hoverImagePoint);
    }, [activeTool, hoverImagePoint, points]);

    const draftValidation = useMemo(() => {
        if (activeTool !== 'draw' || !isDraftClosed) {
            return null;
        }
        return validatePolygonGeometry(draftPoints, imageWidth, imageHeight);
    }, [activeTool, draftPoints, imageHeight, imageWidth, isDraftClosed]);

    const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
        event.preventDefault();
        const el = containerRef.current;
        if (!el) {
            return;
        }

        const rect = el.getBoundingClientRect();
        const cursorX = event.clientX - rect.left;
        const cursorY = event.clientY - rect.top;

        const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
        const nextZoom = Math.max(0.08, Math.min(6, zoom * factor));

        // Keep original image pixel under cursor stationary while zooming
        const imgX = (cursorX - pan.x) / zoom;
        const imgY = (cursorY - pan.y) / zoom;

        onZoomChange(nextZoom);
        onPanChange({
            x: cursorX - imgX * nextZoom,
            y: cursorY - imgY * nextZoom,
        });
    };

    const handleCanvasMouseDown = (event: MouseEvent<HTMLDivElement>) => {
        // Middle mouse button or Pan tool initiates viewport panning
        if (event.button === 1 || activeTool === 'pan') {
            event.preventDefault();
            setIsPanning(true);
            panOriginRef.current = {
                startX: event.clientX,
                startY: event.clientY,
                panX: pan.x,
                panY: pan.y,
            };
            return;
        }

        if (event.button !== 0) {
            return;
        }

        const imgPt = clientToOriginalImagePoint(event.clientX, event.clientY);

        if (activeTool === 'add') {
            if (points.length < 3) {
                const appended = [...points, imgPt];
                onCommitPoints(appended);
                onSelectVertex(appended.length - 1);
                return;
            }
            const insertion = findClosestEdgeInsertionIndex(points, imgPt);
            if (insertion) {
                const next = [...points];
                next.splice(
                    insertion.insertAfterIndex + 1,
                    0,
                    insertion.projectedPoint,
                );
                onCommitPoints(next);
                onSelectVertex(insertion.insertAfterIndex + 1);
            }
            return;
        }

        if (activeTool === 'draw' && !isDraftClosed) {
            if (draftPoints.length >= 3) {
                const first = draftPoints[0];
                const snapRadiusPx = 14 / zoom;
                if (
                    Math.hypot(imgPt.x - first.x, imgPt.y - first.y) <=
                    snapRadiusPx
                ) {
                    setIsDraftClosed(true);
                    return;
                }
            }
            setDraftPoints((prev) => [...prev, imgPt]);
            return;
        }

        if (activeTool === 'select') {
            onSelectVertex(null);
        }
    };

    const handleCanvasMouseMove = (event: MouseEvent<HTMLDivElement>) => {
        if (isPanning && panOriginRef.current) {
            const dx = event.clientX - panOriginRef.current.startX;
            const dy = event.clientY - panOriginRef.current.startY;
            onPanChange({
                x: panOriginRef.current.panX + dx,
                y: panOriginRef.current.panY + dy,
            });
            return;
        }

        const imgPt = clientToOriginalImagePoint(event.clientX, event.clientY);
        setHoverImagePoint(imgPt);

        if (draggingVertexIndex !== null && activeTool === 'select') {
            setHasMovedDuringDrag(true);
            const updated = points.map((pt, idx) =>
                idx === draggingVertexIndex ? imgPt : pt,
            );
            onPreviewPoints(updated);
        }
    };

    const handleCanvasMouseUp = () => {
        if (isPanning) {
            setIsPanning(false);
            panOriginRef.current = null;
        }

        if (draggingVertexIndex !== null) {
            if (hasMovedDuringDrag) {
                onCommitPoints(points);
            }
            setDraggingVertexIndex(null);
            setHasMovedDuringDrag(false);
        }
    };

    const handleVertexMouseDown = (
        event: MouseEvent<SVGCircleElement>,
        index: number,
    ) => {
        event.stopPropagation();
        if (event.button !== 0) {
            return;
        }

        if (activeTool === 'delete') {
            if (points.length <= 3) {
                return;
            }
            const filtered = points.filter((_, idx) => idx !== index);
            onCommitPoints(filtered);
            onSelectVertex(null);
            return;
        }

        if (activeTool === 'select') {
            onSelectVertex(index);
            setDraggingVertexIndex(index);
            setHasMovedDuringDrag(false);
        }
    };

    const handleConfirmRedraw = () => {
        if (draftPoints.length < 3) {
            return;
        }
        const check = validatePolygonGeometry(
            draftPoints,
            imageWidth,
            imageHeight,
        );
        if (!check.valid) {
            return;
        }
        onCommitPoints(draftPoints);
        setDraftPoints([]);
        setIsDraftClosed(false);
        onFinishRedrawTool();
    };

    const handleCancelRedraw = () => {
        setDraftPoints([]);
        setIsDraftClosed(false);
        onFinishRedrawTool();
    };

    const strokeScale = 1 / Math.max(0.08, zoom);

    const cursorClass =
        isPanning || activeTool === 'pan'
            ? 'cursor-grab active:cursor-grabbing'
            : activeTool === 'add' || activeTool === 'draw'
              ? 'cursor-crosshair'
              : 'cursor-default';

    return (
        <div className="relative overflow-hidden rounded-b-[4px] border border-[#DFDACF] bg-[#1E1E1C]">
            {/* Manual Redraw Status Bar */}
            {activeTool === 'draw' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383733] bg-[#282724] px-4 py-2.5 text-xs text-white">
                    <div className="flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full bg-[#DD3910]" />
                        {!isDraftClosed ? (
                            <span>
                                <strong>Mode Gambar Manual:</strong> Klik
                                mengikuti tepi pattern ({draftPoints.length}{' '}
                                titik).{' '}
                                {draftPoints.length >= 3
                                    ? 'Klik titik pertama (hijau) atau tombol Tutup Polygon untuk menyelesaikan.'
                                    : 'Tambahkan minimal 3 titik.'}
                            </span>
                        ) : draftValidation?.valid ? (
                            <span className="text-[#9EE0B5]">
                                Preview polygon tertutup valid (
                                {draftPoints.length} titik). Klik{' '}
                                <strong>Confirm Redraw</strong> untuk menyimpan
                                ke editor.
                            </span>
                        ) : (
                            <span className="text-[#FF9D8E]">
                                {draftValidation?.error ??
                                    'Polygon belum valid.'}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        {!isDraftClosed && draftPoints.length > 0 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setDraftPoints((prev) => prev.slice(0, -1))
                                }
                                className="cursor-pointer rounded-[2px] border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                            >
                                Hapus Titik Terakhir
                            </button>
                        )}
                        {!isDraftClosed && draftPoints.length >= 3 && (
                            <button
                                type="button"
                                onClick={() => setIsDraftClosed(true)}
                                className="cursor-pointer rounded-[2px] bg-[#2F6B48] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#25573A]"
                            >
                                Tutup Polygon
                            </button>
                        )}
                        {isDraftClosed && (
                            <button
                                type="button"
                                disabled={!draftValidation?.valid}
                                onClick={handleConfirmRedraw}
                                className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#B82D0B] disabled:opacity-40"
                            >
                                Confirm Redraw
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleCancelRedraw}
                            className="cursor-pointer rounded-[2px] border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Main Interactive Viewport */}
            <div
                ref={containerRef}
                onWheel={handleWheel}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className={`relative h-[540px] w-full overflow-hidden select-none ${cursorClass}`}
                style={{
                    backgroundImage:
                        'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                }}
            >
                <svg className="h-full w-full">
                    <g
                        transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
                    >
                        {/* Original Image Frame in Exact Pixel Space (0..imageWidth, 0..imageHeight) */}
                        <rect
                            x={0}
                            y={0}
                            width={imageWidth}
                            height={imageHeight}
                            fill="#FAF8F2"
                            stroke="#DFDACF"
                            strokeWidth={1.5 * strokeScale}
                        />

                        {imageUrl && (
                            <image
                                href={imageUrl}
                                x={0}
                                y={0}
                                width={imageWidth}
                                height={imageHeight}
                                preserveAspectRatio="none"
                            />
                        )}

                        {/* Subtle Ghost Reference of Original OpenCV AI Detection */}
                        {originalPoints &&
                            originalPoints.length >= 3 &&
                            activeTool !== 'draw' && (
                                <polygon
                                    points={originalPoints
                                        .map((p) => `${p.x},${p.y}`)
                                        .join(' ')}
                                    fill="none"
                                    stroke="rgba(31, 99, 71, 0.55)"
                                    strokeWidth={1.5 * strokeScale}
                                    strokeDasharray={`${5 * strokeScale} ${4 * strokeScale}`}
                                />
                            )}

                        {/* Pixel Bounding Box Overlay */}
                        {showBoundingBox && pixelBounds && (
                            <g>
                                <rect
                                    x={pixelBounds.min_x}
                                    y={pixelBounds.min_y}
                                    width={pixelBounds.width}
                                    height={pixelBounds.height}
                                    fill="none"
                                    stroke="#2563EB"
                                    strokeWidth={1.4 * strokeScale}
                                    strokeDasharray={`${6 * strokeScale} ${4 * strokeScale}`}
                                />
                                <text
                                    x={pixelBounds.min_x}
                                    y={Math.max(
                                        14 * strokeScale,
                                        pixelBounds.min_y - 6 * strokeScale,
                                    )}
                                    fill="#60A5FA"
                                    fontSize={12 * strokeScale}
                                    fontWeight="bold"
                                >
                                    {Math.round(pixelBounds.width)} ×{' '}
                                    {Math.round(pixelBounds.height)} px
                                </text>
                            </g>
                        )}

                        {/* Active Polygon Fill & Edges */}
                        {activeTool !== 'draw' && points.length >= 3 && (
                            <g>
                                <polygon
                                    points={points
                                        .map((p) => `${p.x},${p.y}`)
                                        .join(' ')}
                                    fill={
                                        intersectingEdges.size > 0
                                            ? 'rgba(201, 59, 43, 0.22)'
                                            : 'rgba(221, 57, 16, 0.16)'
                                    }
                                    stroke="none"
                                />

                                {points.map((pt, idx) => {
                                    const next =
                                        points[(idx + 1) % points.length];
                                    const isBadEdge =
                                        intersectingEdges.has(idx);
                                    return (
                                        <line
                                            key={`edge-${idx}`}
                                            x1={pt.x}
                                            y1={pt.y}
                                            x2={next.x}
                                            y2={next.y}
                                            stroke={
                                                isBadEdge
                                                    ? '#EF4444'
                                                    : '#DD3910'
                                            }
                                            strokeWidth={
                                                (isBadEdge ? 3.2 : 2.2) *
                                                strokeScale
                                            }
                                        />
                                    );
                                })}
                            </g>
                        )}

                        {/* Projected Insertion Point Preview in 'add' Mode */}
                        {activeTool === 'add' && edgeProjection && (
                            <circle
                                cx={edgeProjection.projectedPoint.x}
                                cy={edgeProjection.projectedPoint.y}
                                r={6.5 * strokeScale}
                                fill="#22C55E"
                                stroke="#FFFFFF"
                                strokeWidth={2 * strokeScale}
                                className="pointer-events-none"
                            />
                        )}

                        {/* Interactive Polygon Vertices */}
                        {activeTool !== 'draw' &&
                            points.map((pt, idx) => {
                                const isSelected = selectedVertexIndex === idx;
                                const isDeleteMode = activeTool === 'delete';
                                return (
                                    <circle
                                        key={`vertex-${idx}`}
                                        cx={pt.x}
                                        cy={pt.y}
                                        r={
                                            (isSelected ? 7.5 : 5.5) *
                                            strokeScale
                                        }
                                        fill={
                                            isDeleteMode
                                                ? '#EF4444'
                                                : isSelected
                                                  ? '#252525'
                                                  : '#FFFFFF'
                                        }
                                        stroke={
                                            isSelected ? '#FFFFFF' : '#DD3910'
                                        }
                                        strokeWidth={2.2 * strokeScale}
                                        onMouseDown={(e) =>
                                            handleVertexMouseDown(e, idx)
                                        }
                                        className={
                                            activeTool === 'select'
                                                ? 'cursor-move'
                                                : isDeleteMode
                                                  ? 'cursor-pointer'
                                                  : ''
                                        }
                                    />
                                );
                            })}

                        {/* Manual Redraw ("Draw Polygon from Scratch") Overlay */}
                        {activeTool === 'draw' && draftPoints.length > 0 && (
                            <g>
                                {isDraftClosed ? (
                                    <polygon
                                        points={draftPoints
                                            .map((p) => `${p.x},${p.y}`)
                                            .join(' ')}
                                        fill="rgba(47, 107, 72, 0.22)"
                                        stroke="#22C55E"
                                        strokeWidth={2.4 * strokeScale}
                                    />
                                ) : (
                                    <>
                                        <polyline
                                            points={draftPoints
                                                .map((p) => `${p.x},${p.y}`)
                                                .join(' ')}
                                            fill="none"
                                            stroke="#DD3910"
                                            strokeWidth={2.2 * strokeScale}
                                        />
                                        {hoverImagePoint && (
                                            <line
                                                x1={
                                                    draftPoints[
                                                        draftPoints.length - 1
                                                    ].x
                                                }
                                                y1={
                                                    draftPoints[
                                                        draftPoints.length - 1
                                                    ].y
                                                }
                                                x2={hoverImagePoint.x}
                                                y2={hoverImagePoint.y}
                                                stroke="#F59E0B"
                                                strokeWidth={1.6 * strokeScale}
                                                strokeDasharray={`${5 * strokeScale} ${4 * strokeScale}`}
                                            />
                                        )}
                                    </>
                                )}

                                {draftPoints.map((pt, idx) => {
                                    const isFirst = idx === 0;
                                    const canClose =
                                        isFirst &&
                                        !isDraftClosed &&
                                        draftPoints.length >= 3;
                                    return (
                                        <circle
                                            key={`draft-${idx}`}
                                            cx={pt.x}
                                            cy={pt.y}
                                            r={
                                                (canClose ? 8 : 5.5) *
                                                strokeScale
                                            }
                                            fill={
                                                canClose ? '#22C55E' : '#FFFFFF'
                                            }
                                            stroke={
                                                canClose ? '#FFFFFF' : '#DD3910'
                                            }
                                            strokeWidth={2.2 * strokeScale}
                                        />
                                    );
                                })}
                            </g>
                        )}
                    </g>
                </svg>

                {/* Live Pixel Coordinate Readout (Bottom Left) */}
                <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-[2px] border border-white/15 bg-[#181816]/90 px-3 py-1.5 text-[11px] text-white/85">
                    <span>
                        Image: {imageWidth} &times; {imageHeight} px
                    </span>
                    <span>&middot;</span>
                    <span>Vertices: {activeDisplayPoints.length}</span>
                    {hoverImagePoint && (
                        <>
                            <span>&middot;</span>
                            <span>
                                X: {hoverImagePoint.x.toFixed(0)} px, Y:{' '}
                                {hoverImagePoint.y.toFixed(0)} px
                            </span>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
