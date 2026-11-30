import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PieceConflictInfo, WorkspacePiece } from './types';

interface WorkspacePatternPieceProps {
    piece: WorkspacePiece;
    isSelected: boolean;
    conflict?: PieceConflictInfo;
    isPreview?: boolean;
    onPointerDownPiece: (
        event: ReactPointerEvent<SVGGElement>,
        piece: WorkspacePiece,
    ) => void;
    onRotateHandlePointerDown: (
        event: ReactPointerEvent<SVGCircleElement>,
        piece: WorkspacePiece,
    ) => void;
}

export function WorkspacePatternPiece({
    piece,
    isSelected,
    conflict,
    isPreview = false,
    onPointerDownPiece,
    onRotateHandlePointerDown,
}: WorkspacePatternPieceProps) {
    const centerX = piece.width / 2;
    const centerY = piece.height / 2;
    const hasConflict = Boolean(conflict?.hasConflict);

    const fillColor = hasConflict
        ? '#FEE2E2'
        : isSelected
          ? '#FFF4F0'
          : piece.tint;

    const strokeColor = hasConflict
        ? '#DC2626'
        : isSelected
          ? '#DD3910'
          : '#252525';

    const labelColor = hasConflict
        ? '#B91C1C'
        : isSelected
          ? '#B82D0B'
          : '#252525';

    const conflictTag = conflict?.outOfBounds
        ? 'OUTSIDE'
        : conflict?.overlap
          ? 'OVERLAP'
          : conflict?.spacing
            ? 'SPACING'
            : null;

    return (
        <g
            transform={`translate(${piece.x}, ${piece.y}) rotate(${piece.rotation}, ${centerX}, ${centerY})`}
            onPointerDown={
                isPreview
                    ? undefined
                    : (event) => onPointerDownPiece(event, piece)
            }
            opacity={isPreview ? 0.92 : 1}
            className={
                isPreview
                    ? 'pointer-events-none'
                    : piece.locked
                      ? 'cursor-not-allowed'
                      : 'cursor-grab active:cursor-grabbing'
            }
            role={isPreview ? undefined : 'button'}
            tabIndex={isPreview ? undefined : 0}
            aria-label={`${piece.name} (${piece.code})${hasConflict ? ' - placement conflict' : ''}${piece.locked ? ' - locked' : ''}`}
        >
            <path
                d={piece.path}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={hasConflict || isSelected ? 2.2 : 1.35}
                strokeLinejoin="round"
                strokeDasharray={isPreview ? '5 3' : undefined}
            />

            <path
                d={piece.seamPath}
                fill="none"
                stroke={
                    hasConflict ? '#DC2626' : isSelected ? '#DD3910' : '#7E796F'
                }
                strokeOpacity={hasConflict ? 0.65 : isSelected ? 0.55 : 0.45}
                strokeWidth={0.9}
                strokeDasharray="4 3"
                pointerEvents="none"
            />

            {/* Subtle grainline arrow */}
            <g pointerEvents="none">
                <line
                    x1={piece.grainLine.x1}
                    y1={piece.grainLine.y1}
                    x2={piece.grainLine.x2}
                    y2={piece.grainLine.y2}
                    stroke={
                        hasConflict
                            ? '#DC2626'
                            : isSelected
                              ? '#DD3910'
                              : '#6E6B64'
                    }
                    strokeOpacity={0.65}
                    strokeWidth={1}
                />
                <circle
                    cx={piece.grainLine.x1}
                    cy={piece.grainLine.y1}
                    r={2}
                    fill={hasConflict ? '#DC2626' : '#6E6B64'}
                    opacity={0.7}
                />
            </g>

            {/* Label */}
            <text
                x={centerX}
                y={centerY - 3}
                textAnchor="middle"
                fill={labelColor}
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
                y={centerY + 10}
                textAnchor="middle"
                fill={hasConflict ? '#991B1B' : '#6E6B64'}
                fontSize={8.5}
                fontWeight={600}
                pointerEvents="none"
                style={{ fontFamily: 'Urbanist, sans-serif' }}
            >
                {piece.name}
            </text>

            {/* Conflict indicator tag on piece */}
            {conflictTag && (
                <g
                    transform={`translate(${centerX}, ${centerY + 23})`}
                    pointerEvents="none"
                >
                    <rect
                        x={-26}
                        y={-8}
                        width={52}
                        height={14}
                        rx={2}
                        fill="#DC2626"
                    />
                    <text
                        x={0}
                        y={2}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={7.5}
                        fontWeight={700}
                        letterSpacing="0.08em"
                        style={{ fontFamily: 'Urbanist, sans-serif' }}
                    >
                        {conflictTag}
                    </text>
                </g>
            )}

            {/* Lock indicator */}
            {piece.locked && (
                <g
                    transform={`translate(${centerX}, ${Math.max(18, centerY - 22)})`}
                    pointerEvents="none"
                >
                    <rect
                        x={-20}
                        y={-7}
                        width={40}
                        height={13}
                        rx={2}
                        fill="#252525"
                    />
                    <text
                        x={0}
                        y={2}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={7}
                        fontWeight={700}
                        letterSpacing="0.08em"
                        style={{ fontFamily: 'Urbanist, sans-serif' }}
                    >
                        LOCKED
                    </text>
                </g>
            )}

            {/* Rotate handle when selected & unlocked */}
            {isSelected && !piece.locked && !isPreview && (
                <g>
                    <line
                        x1={centerX}
                        y1={4}
                        x2={centerX}
                        y2={-18}
                        stroke={hasConflict ? '#DC2626' : '#DD3910'}
                        strokeWidth={1.3}
                        pointerEvents="none"
                    />
                    <circle
                        cx={centerX}
                        cy={-20}
                        r={6.5}
                        fill={hasConflict ? '#DC2626' : '#DD3910'}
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
