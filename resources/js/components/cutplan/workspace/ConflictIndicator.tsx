import type { ConflictSummary, FabricConfig } from './types';
import { formatMeasure } from './units';

interface ConflictIndicatorProps {
    conflicts: ConflictSummary;
    fabricConfig: FabricConfig;
    placedCount: number;
    trayCount: number;
    zoom: number;
}

export function ConflictIndicator({
    conflicts,
    fabricConfig,
    placedCount,
    trayCount,
    zoom,
}: ConflictIndicatorProps) {
    const hasIssues = conflicts.totalConflictingPieces > 0;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFDACF] bg-[#FAF8F2] px-4 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
                {hasIssues ? (
                    <span
                        role="status"
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#DC2626]/40 bg-[#FEE2E2] px-2.5 py-0.5 font-semibold text-[#B91C1C]"
                    >
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                        <span>
                            {conflicts.totalConflictingPieces}{' '}
                            {conflicts.totalConflictingPieces === 1
                                ? 'placement conflict'
                                : 'placement conflicts'}
                        </span>
                    </span>
                ) : (
                    <span
                        role="status"
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-0.5 font-semibold text-[#252525]"
                    >
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#252525]" />
                        <span>All patterns fit</span>
                    </span>
                )}

                {conflicts.overlapPairs > 0 && (
                    <span className="rounded-[2px] border border-[#DC2626]/25 bg-white px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">
                        {conflicts.overlapPairs}{' '}
                        {conflicts.overlapPairs === 1 ? 'overlap' : 'overlaps'}
                    </span>
                )}

                {conflicts.spacingPairs > 0 && (
                    <span className="rounded-[2px] border border-[#DC2626]/25 bg-white px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">
                        Minimum spacing violated
                    </span>
                )}

                {conflicts.outOfBoundsCount > 0 && (
                    <span className="rounded-[2px] border border-[#DC2626]/25 bg-white px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">
                        {conflicts.outOfBoundsCount}{' '}
                        {conflicts.outOfBoundsCount === 1
                            ? 'pattern outside fabric'
                            : 'patterns outside fabric'}
                    </span>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6E6B64]">
                <span>
                    Sheet:{' '}
                    <strong className="font-semibold text-[#252525]">
                        {formatMeasure(fabricConfig.length, fabricConfig.unit)}{' '}
                        &times;{' '}
                        {formatMeasure(fabricConfig.width, fabricConfig.unit)}
                    </strong>
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>
                    Min Gap:{' '}
                    <strong className="font-semibold text-[#252525]">
                        {formatMeasure(
                            fabricConfig.minSpacing,
                            fabricConfig.unit,
                        )}
                    </strong>
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>
                    Placed:{' '}
                    <strong className="font-semibold text-[#252525]">
                        {placedCount}
                    </strong>{' '}
                    / Total:{' '}
                    <strong className="font-semibold text-[#252525]">
                        {placedCount + trayCount}
                    </strong>
                </span>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
            </div>
        </div>
    );
}
