import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PlacedPatternPiece } from './patternCatalog';

interface PatternPieceProps {
    piece: PlacedPatternPiece;
    isSelected: boolean;
    isOverlapping: boolean;
    onSelectPointerDown: (
        event: ReactPointerEvent<SVGGElement>,
        piece: PlacedPatternPiece,
    ) => void;
    onRotateHandlePointerDown: (
        event: ReactPointerEvent<SVGCircleElement>,
        piece: PlacedPatternPiece,
    ) => void;
}

export function PatternPiece({
    piece,
    isSelected,
    isOverlapping,
    onSelectPointerDown,
    onRotateHandlePointerDown,
}: PatternPieceProps) {
    const centerX = piece.width / 2;
    const centerY = piece.height / 2;

    const fill = isOverlapping
        ? '#FEE2E2'
        : isSelected
          ? '#FFF4F0'
          : piece.tint;
    const stroke = isOverlapping
        ? '#DC2626'
        : isSelected
          ? '#DD3910'
          : '#252525';

    return (
        <g
            transform={`translate(${piece.x}, ${piece.y}) rotate(${piece.rotation}, ${centerX}, ${centerY})`}
            onPointerDown={(event) => onSelectPointerDown(event, piece)}
            data-sim-keep-selection="true"
            className="cursor-grab outline-none focus:outline-none focus-visible:outline-none active:cursor-grabbing"
            role="button"
            tabIndex={0}
            aria-label={`${piece.name} (${piece.code})${isOverlapping ? ' — tertumpuk' : ''}`}
        >
            <path
                d={piece.path}
                fill={fill}
                stroke={stroke}
                strokeWidth={isOverlapping || isSelected ? 2.1 : 1.35}
                strokeLinejoin="round"
                className="transition-colors duration-100 hover:fill-[#FDF7F3]"
            />

            <path
                d={piece.seamPath}
                fill="none"
                stroke={
                    isOverlapping
                        ? '#DC2626'
                        : isSelected
                          ? '#DD3910'
                          : '#7E796F'
                }
                strokeOpacity={isOverlapping ? 0.65 : isSelected ? 0.55 : 0.45}
                strokeWidth={0.9}
                strokeDasharray="4 3"
                pointerEvents="none"
            />

            <line
                x1={piece.grainLine.x1}
                y1={piece.grainLine.y1}
                x2={piece.grainLine.x2}
                y2={piece.grainLine.y2}
                stroke={
                    isOverlapping
                        ? '#DC2626'
                        : isSelected
                          ? '#DD3910'
                          : '#6E6B64'
                }
                strokeOpacity={0.55}
                strokeWidth={1}
                pointerEvents="none"
            />

            <text
                x={centerX}
                y={centerY - 4}
                textAnchor="middle"
                fill={
                    isOverlapping
                        ? '#B91C1C'
                        : isSelected
                          ? '#B82D0B'
                          : '#252525'
                }
                fontSize={10}
                fontWeight={700}
                letterSpacing="0.06em"
                pointerEvents="none"
                style={{ fontFamily: 'Urbanist, sans-serif' }}
            >
                {piece.code}
            </text>
            <text
                x={centerX}
                y={centerY + 9}
                textAnchor="middle"
                fill={isOverlapping ? '#991B1B' : '#6E6B64'}
                fontSize={8.5}
                fontWeight={500}
                pointerEvents="none"
                style={{ fontFamily: 'Urbanist, sans-serif' }}
            >
                {piece.name}
            </text>

            {isSelected && (
                <g>
                    <line
                        x1={centerX}
                        y1={4}
                        x2={centerX}
                        y2={-16}
                        stroke={isOverlapping ? '#DC2626' : '#DD3910'}
                        strokeWidth={1.25}
                        pointerEvents="none"
                    />
                    <circle
                        cx={centerX}
                        cy={-18}
                        r={6}
                        fill={isOverlapping ? '#DC2626' : '#DD3910'}
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
                        className="cursor-alias"
                        onPointerDown={(event) => {
                            event.stopPropagation();
                            onRotateHandlePointerDown(event, piece);
                        }}
                    />
                </g>
            )}
        </g>
    );
}
