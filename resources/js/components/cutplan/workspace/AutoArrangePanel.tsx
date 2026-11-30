import type {
    AutoArrangeOptions,
    ConflictSummary,
    FabricConfig,
    RotationConstraint,
} from './types';

interface AutoArrangePanelProps {
    fabricConfig: FabricConfig;
    options: AutoArrangeOptions;
    onChangeOptions: (next: AutoArrangeOptions) => void;
    placedCount: number;
    hasPreview: boolean;
    previewConflicts: ConflictSummary | null;
    onRunAutoArrange: () => void;
    onApplyPreview: () => void;
    onCancelPreview: () => void;
}

export function AutoArrangePanel({
    fabricConfig,
    options,
    onChangeOptions,
    placedCount,
    hasPreview,
    previewConflicts,
    onRunAutoArrange,
    onApplyPreview,
    onCancelPreview,
}: AutoArrangePanelProps) {
    const stepValue =
        fabricConfig.unit === 'm' ? 0.01 : fabricConfig.unit === 'mm' ? 5 : 0.5;

    return (
        <div className="space-y-5">
            <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    AI Assist Mode
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-[0.02em] text-[#252525] uppercase">
                    Auto Arrange
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6B64]">
                    Generate a simulated layout preview using your spacing and
                    orientation constraints.
                </p>
            </div>

            <div className="space-y-3.5 border-t border-[#EFECE3] pt-4">
                <div className="space-y-1.5">
                    <label
                        htmlFor="ai-min-spacing"
                        className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Minimum Spacing ({fabricConfig.unit})
                    </label>
                    <input
                        id="ai-min-spacing"
                        type="number"
                        min={0}
                        step={stepValue}
                        value={
                            options.minSpacingOverride ??
                            fabricConfig.minSpacing
                        }
                        onChange={(e) =>
                            onChangeOptions({
                                ...options,
                                minSpacingOverride: Math.max(
                                    0,
                                    Number.parseFloat(e.target.value) || 0,
                                ),
                            })
                        }
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    />
                </div>

                <div className="space-y-1.5">
                    <label
                        htmlFor="ai-rotation-rule"
                        className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Rotation Constraints
                    </label>
                    <select
                        id="ai-rotation-rule"
                        value={options.rotationRule}
                        onChange={(e) =>
                            onChangeOptions({
                                ...options,
                                rotationRule: e.target
                                    .value as RotationConstraint,
                            })
                        }
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    >
                        <option value="90deg">
                            90&deg; Steps (0 / 90 / 180 / 270)
                        </option>
                        <option value="grainline">
                            Grainline Only (0&deg; / 180&deg;)
                        </option>
                        <option value="locked">
                            Locked Orientation (0&deg;)
                        </option>
                    </select>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-[#252525]">
                    <input
                        type="checkbox"
                        checked={options.respectBoundaries}
                        onChange={(e) =>
                            onChangeOptions({
                                ...options,
                                respectBoundaries: e.target.checked,
                            })
                        }
                        className="mt-0.5 h-3.5 w-3.5 rounded-[2px] accent-[#DD3910]"
                    />
                    <span>Enforce fabric boundaries &amp; edge margin</span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#252525]">
                    <input
                        type="checkbox"
                        checked={options.respectGrainline}
                        onChange={(e) =>
                            onChangeOptions({
                                ...options,
                                respectGrainline: e.target.checked,
                            })
                        }
                        className="mt-0.5 h-3.5 w-3.5 rounded-[2px] accent-[#DD3910]"
                    />
                    <span>Restrict to pattern grainline direction</span>
                </label>
            </div>

            {hasPreview ? (
                <div className="space-y-3 rounded-[2px] border border-[#DD3910]/40 bg-[#FFF4F0] p-3.5">
                    <p className="text-xs font-bold text-[#252525]">
                        Preview Ready
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#6E6B64]">
                        {previewConflicts &&
                        previewConflicts.totalConflictingPieces > 0
                            ? `${previewConflicts.totalConflictingPieces} piece(s) still show placement conflicts within these dimensions.`
                            : 'Simulated arrangement places all movable pieces with zero conflicts.'}
                    </p>
                    <div className="space-y-2 pt-1">
                        <button
                            type="button"
                            onClick={onApplyPreview}
                            className="w-full cursor-pointer rounded-[2px] bg-[#DD3910] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            Apply Layout
                        </button>
                        <button
                            type="button"
                            onClick={onCancelPreview}
                            className="w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                        >
                            Cancel / Keep Current
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    disabled={placedCount === 0}
                    onClick={onRunAutoArrange}
                    className="w-full cursor-pointer rounded-[2px] bg-[#DD3910] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Auto Arrange
                </button>
            )}

            <p className="border-t border-[#EFECE3] pt-3 text-[11px] leading-relaxed text-[#6E6B64]">
                UI Prototype Notice: Auto Arrange uses a lightweight frontend
                placement simulation for preview purposes, not an industrial AI
                nesting engine.
            </p>
        </div>
    );
}
