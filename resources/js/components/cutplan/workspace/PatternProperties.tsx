import type {
    FabricConfig,
    PieceConflictInfo,
    RotationConstraint,
    WorkspacePiece,
} from './types';
import { fromSvgUnits, toSvgUnits } from './units';

interface PatternPropertiesProps {
    piece: WorkspacePiece;
    fabricConfig: FabricConfig;
    conflict?: PieceConflictInfo;
    onMove: (id: string, x: number, y: number) => void;
    onRotate: (id: string, rotation: number) => void;
    onToggleLock: (id: string) => void;
    onChangeAllowedRotation: (id: string, rule: RotationConstraint) => void;
    onDuplicate: (id: string) => void;
    onMoveToTray: (id: string) => void;
    onRemove: (id: string) => void;
}

export function PatternProperties({
    piece,
    fabricConfig,
    conflict,
    onMove,
    onRotate,
    onToggleLock,
    onChangeAllowedRotation,
    onDuplicate,
    onMoveToTray,
    onRemove,
}: PatternPropertiesProps) {
    const unit = fabricConfig.unit;
    const xDisplay = fromSvgUnits(piece.x, unit);
    const yDisplay = fromSvgUnits(piece.y, unit);

    return (
        <div className="space-y-4">
            <div className="border-b border-[#EFECE3] pb-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Selected Pattern
                    </span>
                    <span className="rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#6E6B64]">
                        {piece.code}
                    </span>
                </div>
                <h2 className="mt-1 text-base font-bold text-[#252525]">
                    {piece.name}
                </h2>
                <p className="text-xs text-[#6E6B64]">
                    {piece.categoryLabel} &middot; {piece.variantName}
                </p>
            </div>

            {conflict?.hasConflict && (
                <div
                    role="status"
                    className="rounded-[2px] border border-[#DC2626]/40 bg-[#FEE2E2] px-3 py-2 text-[11px] font-medium text-[#B91C1C]"
                >
                    Conflict detected:{' '}
                    {[
                        conflict.outOfBounds && 'outside fabric boundary',
                        conflict.overlap && 'overlapping another pattern',
                        conflict.spacing && 'minimum spacing violated',
                    ]
                        .filter(Boolean)
                        .join(', ')}
                    .
                </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                    <label
                        htmlFor="prop-x"
                        className="block text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase"
                    >
                        X ({unit})
                    </label>
                    <input
                        id="prop-x"
                        type="number"
                        step={unit === 'm' ? 0.05 : 1}
                        disabled={piece.locked}
                        value={xDisplay}
                        onChange={(e) => {
                            const val = Number.parseFloat(e.target.value) || 0;
                            onMove(
                                piece.instanceId,
                                Math.round(toSvgUnits(val, unit)),
                                piece.y,
                            );
                        }}
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none disabled:opacity-50"
                    />
                </div>

                <div className="space-y-1">
                    <label
                        htmlFor="prop-y"
                        className="block text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase"
                    >
                        Y ({unit})
                    </label>
                    <input
                        id="prop-y"
                        type="number"
                        step={unit === 'm' ? 0.05 : 1}
                        disabled={piece.locked}
                        value={yDisplay}
                        onChange={(e) => {
                            const val = Number.parseFloat(e.target.value) || 0;
                            onMove(
                                piece.instanceId,
                                piece.x,
                                Math.round(toSvgUnits(val, unit)),
                            );
                        }}
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none disabled:opacity-50"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label
                        htmlFor="prop-rotation"
                        className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase"
                    >
                        Rotation (deg)
                    </label>
                    <span className="font-mono text-xs font-semibold text-[#DD3910]">
                        {piece.rotation}&deg;
                    </span>
                </div>
                <input
                    id="prop-rotation"
                    type="number"
                    min={0}
                    max={359}
                    disabled={piece.locked}
                    value={piece.rotation}
                    onChange={(e) => {
                        const raw = Number.parseInt(e.target.value, 10) || 0;
                        onRotate(piece.instanceId, ((raw % 360) + 360) % 360);
                    }}
                    className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none disabled:opacity-50"
                />
                <div className="grid grid-cols-3 gap-1.5">
                    {[-90, 0, 90].map((delta) => (
                        <button
                            key={delta}
                            type="button"
                            disabled={piece.locked}
                            onClick={() =>
                                onRotate(
                                    piece.instanceId,
                                    delta === 0
                                        ? 0
                                        : (((piece.rotation + delta) % 360) +
                                              360) %
                                              360,
                                )
                            }
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] py-1 text-[11px] font-semibold text-[#252525] hover:border-[#252525] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            {delta === 0
                                ? '0°'
                                : delta > 0
                                  ? `+${delta}°`
                                  : `${delta}°`}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-1.5">
                <label
                    htmlFor="prop-allowed-rotation"
                    className="block text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase"
                >
                    Allowed Rotation
                </label>
                <select
                    id="prop-allowed-rotation"
                    value={piece.allowedRotation}
                    onChange={(e) =>
                        onChangeAllowedRotation(
                            piece.instanceId,
                            e.target.value as RotationConstraint,
                        )
                    }
                    className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                >
                    <option value="any">Free (0&deg;&ndash;360&deg;)</option>
                    <option value="90deg">90&deg; Increments</option>
                    <option value="grainline">
                        Grainline (0&deg; / 180&deg;)
                    </option>
                    <option value="locked">No Rotation (0&deg;)</option>
                </select>
            </div>

            <div className="space-y-2 border-t border-[#EFECE3] pt-3">
                <button
                    type="button"
                    onClick={() => onToggleLock(piece.instanceId)}
                    className={`w-full cursor-pointer rounded-[2px] border px-3 py-2 text-xs font-semibold transition-colors ${
                        piece.locked
                            ? 'border-[#252525] bg-[#252525] text-white'
                            : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]'
                    }`}
                >
                    {piece.locked ? 'Unlock Position' : 'Lock Position'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => onDuplicate(piece.instanceId)}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-2 text-xs font-semibold text-[#252525] hover:border-[#DD3910] hover:text-[#DD3910]"
                    >
                        Duplicate
                    </button>
                    <button
                        type="button"
                        onClick={() => onMoveToTray(piece.instanceId)}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                    >
                        To Tray
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => onRemove(piece.instanceId)}
                    className="w-full cursor-pointer rounded-[2px] border border-[#DC2626]/40 bg-white px-3 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
                >
                    Remove Pattern
                </button>
            </div>
        </div>
    );
}
