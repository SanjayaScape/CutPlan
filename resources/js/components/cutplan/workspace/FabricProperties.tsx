import type { ConflictSummary, FabricConfig } from './types';
import { formatMeasure } from './units';

interface FabricPropertiesProps {
    fabricConfig: FabricConfig;
    placedCount: number;
    trayCount: number;
    conflicts: ConflictSummary;
    onOpenSettings: () => void;
}

export function FabricProperties({
    fabricConfig,
    placedCount,
    trayCount,
    conflicts,
    onOpenSettings,
}: FabricPropertiesProps) {
    return (
        <div className="space-y-5">
            <div className="border-b border-[#EFECE3] pb-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Manual Mode
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-[0.02em] text-[#252525] uppercase">
                    Fabric Properties
                </h2>
                <p className="mt-1 text-xs text-[#6E6B64]">
                    Select a pattern piece on the canvas to edit its position,
                    rotation, or lock state.
                </p>
            </div>

            <dl className="grid grid-cols-2 gap-y-3.5 text-xs">
                <div>
                    <dt className="text-[11px] text-[#6E6B64]">Fabric Width</dt>
                    <dd className="mt-0.5 font-semibold text-[#252525]">
                        {formatMeasure(fabricConfig.width, fabricConfig.unit)}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-[#6E6B64]">
                        Fabric Length
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#252525]">
                        {formatMeasure(fabricConfig.length, fabricConfig.unit)}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-[#6E6B64]">Edge Margin</dt>
                    <dd className="mt-0.5 font-semibold text-[#252525]">
                        {formatMeasure(
                            fabricConfig.edgeMargin,
                            fabricConfig.unit,
                        )}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-[#6E6B64]">Min. Spacing</dt>
                    <dd className="mt-0.5 font-semibold text-[#252525]">
                        {formatMeasure(
                            fabricConfig.minSpacing,
                            fabricConfig.unit,
                        )}
                    </dd>
                </div>
            </dl>

            <div className="border-t border-[#EFECE3] pt-4">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                    Workspace Counts
                </p>
                <dl className="mt-2.5 grid grid-cols-2 gap-y-2.5 text-xs">
                    <div>
                        <dt className="text-[11px] text-[#6E6B64]">
                            Total Pieces
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#252525]">
                            {placedCount + trayCount}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-[11px] text-[#6E6B64]">Placed</dt>
                        <dd className="mt-0.5 font-semibold text-[#252525]">
                            {placedCount}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-[11px] text-[#6E6B64]">In Tray</dt>
                        <dd className="mt-0.5 font-semibold text-[#252525]">
                            {trayCount}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-[11px] text-[#6E6B64]">
                            Conflicts
                        </dt>
                        <dd
                            className={`mt-0.5 font-semibold ${
                                conflicts.totalConflictingPieces > 0
                                    ? 'text-[#DC2626]'
                                    : 'text-[#252525]'
                            }`}
                        >
                            {conflicts.totalConflictingPieces}
                        </dd>
                    </div>
                </dl>
            </div>

            <button
                type="button"
                onClick={onOpenSettings}
                className="w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
            >
                Edit Canvas Dimensions
            </button>
        </div>
    );
}
