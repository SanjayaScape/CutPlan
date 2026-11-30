import type { PointerEvent as ReactPointerEvent } from 'react';
import { useRef, useState } from 'react';
import {
    CANVAS_HEIGHT,
    CANVAS_WIDTH,
    type PlacedPatternPiece,
} from './patternCatalog';
import { PatternPiece } from './PatternPiece';

interface FabricCanvasProps {
    pieces: PlacedPatternPiece[];
    selectedId: string | null;
    overlappingIds: Set<string>;
    onSelectPiece: (id: string | null) => void;
    onMovePiece: (id: string, x: number, y: number) => void;
    onRotatePiece: (id: string, rotation: number) => void;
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
    | null;

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

export function FabricCanvas({
    pieces,
    selectedId,
    overlappingIds,
    onSelectPiece,
    onMovePiece,
    onRotatePiece,
}: FabricCanvasProps) {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [interaction, setInteraction] = useState<InteractionState>(null);

    function toSvgCoords(clientX: number, clientY: number) {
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
        return { x: transformed.x, y: transformed.y };
    }

    function handleSelectPointerDown(
        event: ReactPointerEvent<SVGGElement>,
        piece: PlacedPatternPiece,
    ) {
        event.stopPropagation();
        onSelectPiece(piece.instanceId);

        const coords = toSvgCoords(event.clientX, event.clientY);
        svgRef.current?.setPointerCapture(event.pointerId);
        setInteraction({
            mode: 'drag',
            pieceId: piece.instanceId,
            offsetX: coords.x - piece.x,
            offsetY: coords.y - piece.y,
        });
    }

    function handleRotateHandlePointerDown(
        event: ReactPointerEvent<SVGCircleElement>,
        piece: PlacedPatternPiece,
    ) {
        event.stopPropagation();
        onSelectPiece(piece.instanceId);
        svgRef.current?.setPointerCapture(event.pointerId);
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

        const coords = toSvgCoords(event.clientX, event.clientY);

        if (interaction.mode === 'drag') {
            const target = pieces.find(
                (item) => item.instanceId === interaction.pieceId,
            );
            if (!target) {
                return;
            }
            const nextX = clamp(
                coords.x - interaction.offsetX,
                8,
                CANVAS_WIDTH - target.width - 8,
            );
            const nextY = clamp(
                coords.y - interaction.offsetY,
                20,
                CANVAS_HEIGHT - target.height - 8,
            );
            onMovePiece(
                interaction.pieceId,
                Math.round(nextX),
                Math.round(nextY),
            );
            return;
        }

        const dx = coords.x - interaction.centerX;
        const dy = coords.y - interaction.centerY;
        const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        const normalized = Math.round(((rawAngle % 360) + 360) % 360);
        onRotatePiece(interaction.pieceId, normalized);
    }

    function handlePointerUp(event: ReactPointerEvent<SVGSVGElement>) {
        if (interaction) {
            if (svgRef.current?.hasPointerCapture(event.pointerId)) {
                svgRef.current.releasePointerCapture(event.pointerId);
            }
            setInteraction(null);
        }
    }

    const widthTicks = [0, 150, 300, 450, 600, 750, 900];
    const heightTicks = [0, 100, 200, 300, 400, 500];

    return (
        <div className="w-full overflow-x-auto bg-[#F4F1E8] p-3 sm:p-4">
            <div className="min-w-[640px]">
                <svg
                    ref={svgRef}
                    viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
                    className="block h-auto w-full touch-none border border-[#CFC9BA] bg-[#FAF8F2] select-none"
                    onPointerDown={() => onSelectPiece(null)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    aria-label="Kanvas kain simulasi penataan pola garmen"
                >
                    <defs>
                        <pattern
                            id="cutplan-minor-grid"
                            width="25"
                            height="25"
                            patternUnits="userSpaceOnUse"
                        >
                            <path
                                d="M 25 0 L 0 0 0 25"
                                fill="none"
                                stroke="#E5E0D4"
                                strokeWidth="0.6"
                            />
                        </pattern>
                        <pattern
                            id="cutplan-major-grid"
                            width="100"
                            height="100"
                            patternUnits="userSpaceOnUse"
                        >
                            <rect
                                width="100"
                                height="100"
                                fill="url(#cutplan-minor-grid)"
                            />
                            <path
                                d="M 100 0 L 0 0 0 100"
                                fill="none"
                                stroke="#D8D2C3"
                                strokeWidth="0.9"
                            />
                        </pattern>
                    </defs>

                    <rect
                        width={CANVAS_WIDTH}
                        height={CANVAS_HEIGHT}
                        fill="url(#cutplan-major-grid)"
                    />

                    {/* Fabric selvedge margin lines */}
                    <line
                        x1={0}
                        y1={16}
                        x2={CANVAS_WIDTH}
                        y2={16}
                        stroke="#DD3910"
                        strokeOpacity={0.28}
                        strokeDasharray="3 4"
                        strokeWidth={0.9}
                    />
                    <line
                        x1={0}
                        y1={CANVAS_HEIGHT - 12}
                        x2={CANVAS_WIDTH}
                        y2={CANVAS_HEIGHT - 12}
                        stroke="#DD3910"
                        strokeOpacity={0.28}
                        strokeDasharray="3 4"
                        strokeWidth={0.9}
                    />

                    {/* Minimal edge measurement ticks */}
                    {widthTicks.map((tick) => (
                        <g key={`wx-${tick}`} pointerEvents="none">
                            <line
                                x1={tick}
                                y1={0}
                                x2={tick}
                                y2={5}
                                stroke="#8C877D"
                                strokeWidth={1}
                            />
                            {tick > 0 && tick < CANVAS_WIDTH && (
                                <text
                                    x={tick + 3}
                                    y={11}
                                    fill="#8C877D"
                                    fontSize={8}
                                    style={{
                                        fontFamily: 'Urbanist, sans-serif',
                                    }}
                                >
                                    {Math.round((tick / CANVAS_WIDTH) * 240)}cm
                                </text>
                            )}
                        </g>
                    ))}

                    {heightTicks.map((tick) => (
                        <g key={`hy-${tick}`} pointerEvents="none">
                            <line
                                x1={0}
                                y1={tick}
                                x2={5}
                                y2={tick}
                                stroke="#8C877D"
                                strokeWidth={1}
                            />
                        </g>
                    ))}

                    {pieces.map((piece) => (
                        <PatternPiece
                            key={piece.instanceId}
                            piece={piece}
                            isSelected={piece.instanceId === selectedId}
                            isOverlapping={overlappingIds.has(piece.instanceId)}
                            onSelectPointerDown={handleSelectPointerDown}
                            onRotateHandlePointerDown={
                                handleRotateHandlePointerDown
                            }
                        />
                    ))}
                </svg>
            </div>
        </div>
    );
}
