import type {
    PointerEvent as ReactPointerEvent,
    WheelEvent as ReactWheelEvent,
} from 'react';
import { useRef, useState } from 'react';
import { WorkspacePatternPiece } from './PatternPiece';
import type {
    CanvasTool,
    ConflictSummary,
    FabricConfig,
    WorkspacePiece,
} from './types';
import {
    formatMeasure,
    fromSvgUnits,
    SVG_UNITS_PER_CM,
    toSvgUnits,
} from './units';

interface FabricCanvasProps {
    fabricConfig: FabricConfig;
    pieces: WorkspacePiece[];
    previewPieces: WorkspacePiece[] | null;
    conflicts: ConflictSummary;
    selectedId: string | null;
    activeTool: CanvasTool;
    zoom: number;
    pan: { x: number; y: number };
    showGrid: boolean;
    snapToGrid: boolean;
    onSelectPiece: (id: string | null) => void;
    onBeginTransform: () => void;
    onMovePiece: (id: string, x: number, y: number) => void;
    onRotatePiece: (id: string, rotation: number) => void;
    onEndTransform: () => void;
    onPanChange: (next: { x: number; y: number }) => void;
    onZoomChange: (nextZoom: number) => void;
    onApplyPreview: () => void;
    onCancelPreview: () => void;
}

type InteractionState =
    | {
          mode: 'drag';
          pieceId: string;
          offsetX: number;
          offsetY: number;
      }
    | {
          mode: 'rotate';
          pieceId: string;
          centerX: number;
          centerY: number;
      }
    | {
          mode: 'pan';
          startClientX: number;
          startClientY: number;
          startPanX: number;
          startPanY: number;
      }
    | null;

const SNAP_STEP_SVG = 15; // 5 cm snap increment

export function FabricCanvas({
    fabricConfig,
    pieces,
    previewPieces,
    conflicts,
    selectedId,
    activeTool,
    zoom,
    pan,
    showGrid,
    snapToGrid,
    onSelectPiece,
    onBeginTransform,
    onMovePiece,
    onRotatePiece,
    onEndTransform,
    onPanChange,
    onZoomChange,
    onApplyPreview,
    onCancelPreview,
}: FabricCanvasProps) {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [interaction, setInteraction] = useState<InteractionState>(null);

    const canvasWidth = Math.max(
        120,
        Math.round(toSvgUnits(fabricConfig.length, fabricConfig.unit)),
    );
    const canvasHeight = Math.max(
        90,
        Math.round(toSvgUnits(fabricConfig.width, fabricConfig.unit)),
    );
    const marginSvg = Math.max(
        0,
        toSvgUnits(fabricConfig.edgeMargin, fabricConfig.unit),
    );

    // Extra margin around the fabric sheet so users can drag pieces outside and see boundary detection clearly
    const padX = Math.max(80, Math.round(canvasWidth * 0.14));
    const padY = Math.max(70, Math.round(canvasHeight * 0.16));
    const viewWidth = canvasWidth + padX * 2;
    const viewHeight = canvasHeight + padY * 2;

    const activePieces = previewPieces ?? pieces;

    function toFabricCoords(clientX: number, clientY: number) {
        const svg = svgRef.current;
        if (!svg) {
            return { x: 0, y: 0 };
        }
        const ctm = svg.getScreenCTM();
        if (!ctm) {
            return { x: 0, y: 0 };
        }
        const point = svg.createSVGPoint();
        point.x = clientX;
        point.y = clientY;
        const transformed = point.matrixTransform(ctm.inverse());
        return {
            x: transformed.x - padX,
            y: transformed.y - padY,
        };
    }

    function handleCanvasPointerDown(event: ReactPointerEvent<SVGSVGElement>) {
        if (activeTool === 'pan' || event.button === 1) {
            event.preventDefault();
            svgRef.current?.setPointerCapture(event.pointerId);
            setInteraction({
                mode: 'pan',
                startClientX: event.clientX,
                startClientY: event.clientY,
                startPanX: pan.x,
                startPanY: pan.y,
            });
            return;
        }
        onSelectPiece(null);
    }

    function handlePiecePointerDown(
        event: ReactPointerEvent<SVGGElement>,
        piece: WorkspacePiece,
    ) {
        if (previewPieces) {
            return;
        }
        if (activeTool === 'pan' || event.button === 1) {
            return;
        }
        event.stopPropagation();
        onSelectPiece(piece.instanceId);

        if (piece.locked) {
            return;
        }

        svgRef.current?.setPointerCapture(event.pointerId);
        onBeginTransform();

        if (activeTool === 'rotate') {
            setInteraction({
                mode: 'rotate',
                pieceId: piece.instanceId,
                centerX: piece.x + piece.width / 2,
                centerY: piece.y + piece.height / 2,
            });
            return;
        }

        const coords = toFabricCoords(event.clientX, event.clientY);
        setInteraction({
            mode: 'drag',
            pieceId: piece.instanceId,
            offsetX: coords.x - piece.x,
            offsetY: coords.y - piece.y,
        });
    }

    function handleRotateHandlePointerDown(
        event: ReactPointerEvent<SVGCircleElement>,
        piece: WorkspacePiece,
    ) {
        if (previewPieces || piece.locked) {
            return;
        }
        event.stopPropagation();
        onSelectPiece(piece.instanceId);
        svgRef.current?.setPointerCapture(event.pointerId);
        onBeginTransform();
        setInteraction({
            mode: 'rotate',
            pieceId: piece.instanceId,
            centerX: piece.x + piece.width / 2,
            centerY: piece.y + piece.height / 2,
        });
    }

    function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
        if (!interaction) {
            return;
        }

        if (interaction.mode === 'pan') {
            onPanChange({
                x: Math.round(
                    interaction.startPanX +
                        (event.clientX - interaction.startClientX),
                ),
                y: Math.round(
                    interaction.startPanY +
                        (event.clientY - interaction.startClientY),
                ),
            });
            return;
        }

        const coords = toFabricCoords(event.clientX, event.clientY);

        if (interaction.mode === 'drag') {
            let nextX = coords.x - interaction.offsetX;
            let nextY = coords.y - interaction.offsetY;

            // Clamp within outer viewport padding so piece remains reachable
            nextX = Math.max(
                -padX + 10,
                Math.min(canvasWidth + padX - 40, nextX),
            );
            nextY = Math.max(
                -padY + 10,
                Math.min(canvasHeight + padY - 40, nextY),
            );

            if (snapToGrid) {
                nextX = Math.round(nextX / SNAP_STEP_SVG) * SNAP_STEP_SVG;
                nextY = Math.round(nextY / SNAP_STEP_SVG) * SNAP_STEP_SVG;
            } else {
                nextX = Math.round(nextX);
                nextY = Math.round(nextY);
            }

            onMovePiece(interaction.pieceId, nextX, nextY);
            return;
        }

        const target = pieces.find((p) => p.instanceId === interaction.pieceId);
        const dx = coords.x - interaction.centerX;
        const dy = coords.y - interaction.centerY;
        const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        let normalized = Math.round(((rawAngle % 360) + 360) % 360);

        if (target?.allowedRotation === 'locked') {
            normalized = 0;
        } else if (target?.allowedRotation === 'grainline') {
            normalized = normalized > 90 && normalized < 270 ? 180 : 0;
        } else if (target?.allowedRotation === '90deg' || snapToGrid) {
            normalized = (Math.round(normalized / 15) * 15) % 360;
        }

        onRotatePiece(interaction.pieceId, normalized);
    }

    function handlePointerUp(event: ReactPointerEvent<SVGSVGElement>) {
        if (!interaction) {
            return;
        }
        if (svgRef.current?.hasPointerCapture(event.pointerId)) {
            svgRef.current.releasePointerCapture(event.pointerId);
        }
        const wasTransform =
            interaction.mode === 'drag' || interaction.mode === 'rotate';
        setInteraction(null);
        if (wasTransform) {
            onEndTransform();
        }
    }

    function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
        if (!event.ctrlKey && !event.metaKey) {
            return;
        }
        event.preventDefault();
        const delta = event.deltaY > 0 ? -0.1 : 0.1;
        onZoomChange(
            Math.max(0.4, Math.min(2.4, Math.round((zoom + delta) * 10) / 10)),
        );
    }

    const minorGrid = 5 * SVG_UNITS_PER_CM; // 5 cm
    const majorGrid = 25 * SVG_UNITS_PER_CM; // 25 cm

    const xTickCount = Math.max(
        2,
        Math.floor(canvasWidth / (40 * SVG_UNITS_PER_CM)),
    );
    const xTickStep = canvasWidth / xTickCount;
    const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) =>
        Math.round(i * xTickStep),
    );

    const yTickCount = Math.max(
        2,
        Math.floor(canvasHeight / (30 * SVG_UNITS_PER_CM)),
    );
    const yTickStep = canvasHeight / yTickCount;
    const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) =>
        Math.round(i * yTickStep),
    );

    return (
        <div className="relative flex flex-1 flex-col overflow-hidden bg-[#EAE6DC]">
            {/* Auto Arrange Preview Action Banner */}
            {previewPieces && (
                <div
                    role="status"
                    className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#DD3910]/30 bg-[#FFF4F0] px-4 py-2.5 text-xs"
                >
                    <div className="flex items-center gap-2.5">
                        <span className="inline-block h-2 w-2 rounded-full bg-[#DD3910]" />
                        <span className="font-semibold text-[#252525]">
                            Auto Arrange Preview (Simulated)
                        </span>
                        <span className="text-[#6E6B64]">
                            Review proposed layout before applying changes.
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onCancelPreview}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1 font-semibold text-[#252525] hover:border-[#252525]"
                        >
                            Cancel / Keep Current
                        </button>
                        <button
                            type="button"
                            onClick={onApplyPreview}
                            className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3.5 py-1 font-semibold text-white hover:bg-[#B82D0B]"
                        >
                            Apply Layout
                        </button>
                    </div>
                </div>
            )}

            {/* Viewport */}
            <div
                onWheel={handleWheel}
                className={`relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-6 ${
                    activeTool === 'pan'
                        ? 'cursor-grab active:cursor-grabbing'
                        : ''
                }`}
            >
                <div
                    style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transformOrigin: 'center center',
                    }}
                    className="w-full max-w-[980px] transition-transform duration-75"
                >
                    <svg
                        ref={svgRef}
                        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
                        className="block h-auto w-full touch-none select-none"
                        onPointerDown={handleCanvasPointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        aria-label="Fabric nesting canvas"
                    >
                        <defs>
                            <pattern
                                id="ws-minor-grid"
                                width={minorGrid}
                                height={minorGrid}
                                patternUnits="userSpaceOnUse"
                            >
                                <path
                                    d={`M ${minorGrid} 0 L 0 0 0 ${minorGrid}`}
                                    fill="none"
                                    stroke="#ECE8DD"
                                    strokeWidth="0.7"
                                />
                            </pattern>
                            <pattern
                                id="ws-major-grid"
                                width={majorGrid}
                                height={majorGrid}
                                patternUnits="userSpaceOnUse"
                            >
                                <rect
                                    width={majorGrid}
                                    height={majorGrid}
                                    fill="url(#ws-minor-grid)"
                                />
                                <path
                                    d={`M ${majorGrid} 0 L 0 0 0 ${majorGrid}`}
                                    fill="none"
                                    stroke="#DDD6C7"
                                    strokeWidth="1"
                                />
                            </pattern>
                        </defs>

                        {/* Outer table backdrop */}
                        <rect
                            x={0}
                            y={0}
                            width={viewWidth}
                            height={viewHeight}
                            fill="#EAE6DC"
                        />

                        {/* Fabric Sheet Group */}
                        <g transform={`translate(${padX}, ${padY})`}>
                            {/* Fabric sheet surface */}
                            <rect
                                x={0}
                                y={0}
                                width={canvasWidth}
                                height={canvasHeight}
                                fill={
                                    showGrid ? 'url(#ws-major-grid)' : '#FAF8F2'
                                }
                                stroke="#252525"
                                strokeWidth={1.6}
                            />

                            {fabricConfig.shapeType === 'custom' &&
                                fabricConfig.customImageUrl && (
                                    <image
                                        href={fabricConfig.customImageUrl}
                                        x={0}
                                        y={0}
                                        width={canvasWidth}
                                        height={canvasHeight}
                                        preserveAspectRatio="xMidYMid meet"
                                        opacity={0.85}
                                        pointerEvents="none"
                                    />
                                )}

                            {/* Usable Edge Margin boundary */}
                            {marginSvg > 0 && (
                                <rect
                                    x={marginSvg}
                                    y={marginSvg}
                                    width={Math.max(
                                        1,
                                        canvasWidth - marginSvg * 2,
                                    )}
                                    height={Math.max(
                                        1,
                                        canvasHeight - marginSvg * 2,
                                    )}
                                    fill="none"
                                    stroke="#DD3910"
                                    strokeOpacity={0.35}
                                    strokeDasharray="4 4"
                                    strokeWidth={1}
                                    pointerEvents="none"
                                />
                            )}

                            {/* Length ruler ticks (Top) */}
                            {xTicks.map((tick) => (
                                <g key={`xt-${tick}`} pointerEvents="none">
                                    <line
                                        x1={tick}
                                        y1={-6}
                                        x2={tick}
                                        y2={0}
                                        stroke="#6E6B64"
                                        strokeWidth={1}
                                    />
                                    <text
                                        x={tick}
                                        y={-10}
                                        textAnchor="middle"
                                        fill="#6E6B64"
                                        fontSize={9}
                                        style={{
                                            fontFamily: 'Urbanist, sans-serif',
                                        }}
                                    >
                                        {formatMeasure(
                                            fromSvgUnits(
                                                tick,
                                                fabricConfig.unit,
                                            ),
                                            fabricConfig.unit,
                                        )}
                                    </text>
                                </g>
                            ))}

                            {/* Width ruler ticks (Left) */}
                            {yTicks.map((tick) => (
                                <g key={`yt-${tick}`} pointerEvents="none">
                                    <line
                                        x1={-6}
                                        y1={tick}
                                        x2={0}
                                        y2={tick}
                                        stroke="#6E6B64"
                                        strokeWidth={1}
                                    />
                                    <text
                                        x={-10}
                                        y={tick + 3}
                                        textAnchor="end"
                                        fill="#6E6B64"
                                        fontSize={9}
                                        style={{
                                            fontFamily: 'Urbanist, sans-serif',
                                        }}
                                    >
                                        {formatMeasure(
                                            fromSvgUnits(
                                                tick,
                                                fabricConfig.unit,
                                            ),
                                            fabricConfig.unit,
                                        )}
                                    </text>
                                </g>
                            ))}

                            {/* Empty canvas hint */}
                            {activePieces.length === 0 && (
                                <g pointerEvents="none">
                                    <text
                                        x={canvasWidth / 2}
                                        y={canvasHeight / 2 - 6}
                                        textAnchor="middle"
                                        fill="#6E6B64"
                                        fontSize={14}
                                        fontWeight={600}
                                        style={{
                                            fontFamily: 'Urbanist, sans-serif',
                                        }}
                                    >
                                        No pattern pieces placed on fabric yet
                                    </text>
                                    <text
                                        x={canvasWidth / 2}
                                        y={canvasHeight / 2 + 14}
                                        textAnchor="middle"
                                        fill="#6E6B64"
                                        fontSize={11}
                                        style={{
                                            fontFamily: 'Urbanist, sans-serif',
                                        }}
                                    >
                                        Place pieces from the Pattern Tray below
                                        or open the Pattern Library.
                                    </text>
                                </g>
                            )}

                            {/* Placed Pattern Pieces */}
                            {activePieces.map((piece) => (
                                <WorkspacePatternPiece
                                    key={piece.instanceId}
                                    piece={piece}
                                    isSelected={
                                        !previewPieces &&
                                        piece.instanceId === selectedId
                                    }
                                    conflict={
                                        conflicts.pieceConflicts[
                                            piece.instanceId
                                        ]
                                    }
                                    isPreview={Boolean(previewPieces)}
                                    onPointerDownPiece={handlePiecePointerDown}
                                    onRotateHandlePointerDown={
                                        handleRotateHandlePointerDown
                                    }
                                />
                            ))}
                        </g>
                    </svg>
                </div>
            </div>
        </div>
    );
}
