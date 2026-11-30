import {
    FABRIC_DUMMY_LENGTH_CM,
    FABRIC_DUMMY_WIDTH_CM,
    type PlacedPatternPiece,
} from './patternCatalog';

interface CanvasControlsProps {
    selectedPiece: PlacedPatternPiece | null;
    totalPieces: number;
    overlapCount: number;
    activeFolderLabel: string;
    statusMessage: string;
    onRotatePiece: (id: string, rotation: number) => void;
    onRemovePiece: (id: string) => void;
    onSampleArrange: () => void;
    onResetCanvas: () => void;
}

export function CanvasControls({
    selectedPiece,
    totalPieces,
    overlapCount,
    activeFolderLabel,
    statusMessage,
    onRotatePiece,
    onRemovePiece,
    onSampleArrange,
    onResetCanvas,
}: CanvasControlsProps) {
    function stepRotation(delta: number) {
        if (!selectedPiece) {
            return;
        }
        const next = (((selectedPiece.rotation + delta) % 360) + 360) % 360;
        onRotatePiece(selectedPiece.instanceId, next);
    }

    return (
        <aside
            data-sim-keep-selection="true"
            className="flex w-full flex-col justify-between border-t border-[#DCD7CA] bg-white p-4 lg:w-64 lg:shrink-0 lg:border-t-0 lg:border-l"
        >
            <div className="space-y-5">
                <div className="border-b border-[#ECE8DD] pb-4">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                        Fabric Spec (Demo)
                    </p>
                    <dl className="mt-2.5 grid grid-cols-2 gap-y-2 text-xs">
                        <div>
                            <dt className="text-[11px] text-[#6E6B64]">
                                Lebar
                            </dt>
                            <dd className="font-semibold text-[#252525]">
                                {FABRIC_DUMMY_WIDTH_CM} cm
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[11px] text-[#6E6B64]">
                                Panjang
                            </dt>
                            <dd className="font-semibold text-[#252525]">
                                {FABRIC_DUMMY_LENGTH_CM} cm
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[11px] text-[#6E6B64]">
                                Koleksi
                            </dt>
                            <dd className="font-semibold text-[#252525]">
                                {activeFolderLabel}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[11px] text-[#6E6B64]">
                                Jumlah Pola
                            </dt>
                            <dd className="font-semibold text-[#252525]">
                                {totalPieces} pcs
                            </dd>
                        </div>
                    </dl>
                </div>

                <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                        Selected Pattern
                    </p>

                    {selectedPiece ? (
                        <div className="mt-2.5 space-y-3.5">
                            <div className="flex items-center justify-between border border-[#E5E1D6] bg-[#FAF8F2] px-3 py-2">
                                <div>
                                    <p className="text-xs font-semibold text-[#252525]">
                                        {selectedPiece.name}
                                    </p>
                                    <p className="text-[10px] text-[#6E6B64]">
                                        {selectedPiece.code}
                                    </p>
                                </div>
                                <span className="rounded-[2px] bg-[#DD3910]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#DD3910]">
                                    Selected
                                </span>
                            </div>

                            <div>
                                <div className="flex items-center justify-between text-xs">
                                    <label
                                        htmlFor="pattern-rotation-input"
                                        className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase"
                                    >
                                        ROTATION (DEG)
                                    </label>
                                    <span className="font-mono text-xs font-semibold text-[#DD3910]">
                                        {selectedPiece.rotation}&deg;
                                    </span>
                                </div>

                                <input
                                    id="pattern-rotation-input"
                                    type="number"
                                    min={0}
                                    max={359}
                                    value={selectedPiece.rotation}
                                    onChange={(event) => {
                                        const raw =
                                            Number.parseInt(
                                                event.target.value,
                                                10,
                                            ) || 0;
                                        onRotatePiece(
                                            selectedPiece.instanceId,
                                            ((raw % 360) + 360) % 360,
                                        );
                                    }}
                                    className="mt-2 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                                />

                                <div className="mt-2 grid grid-cols-3 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => stepRotation(-90)}
                                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] py-1 text-[11px] font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                                    >
                                        -90&deg;
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onRotatePiece(
                                                selectedPiece.instanceId,
                                                0,
                                            )
                                        }
                                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] py-1 text-[11px] font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                                    >
                                        0&deg;
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepRotation(90)}
                                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] py-1 text-[11px] font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                                    >
                                        +90&deg;
                                    </button>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    onRemovePiece(selectedPiece.instanceId)
                                }
                                className="w-full rounded-[2px] border border-[#DD3910]/40 bg-white px-3 py-2 text-xs font-medium text-[#DD3910] transition-colors hover:bg-[#DD3910] hover:text-white"
                            >
                                Hapus Pola Terpilih
                            </button>
                        </div>
                    ) : (
                        <p className="mt-2.5 border border-dashed border-[#DCD7CA] bg-[#FAF8F2] p-3 text-xs leading-relaxed text-[#6E6B64]">
                            Klik pola di kanvas untuk menggeser, memutar hingga
                            360&deg;, atau menghapus pola.
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-[#ECE8DD] pt-4">
                {overlapCount > 0 && (
                    <p
                        role="status"
                        className="rounded-[2px] border border-[#DC2626]/35 bg-[#FEE2E2] px-2.5 py-1.5 text-[11px] font-semibold text-[#B91C1C]"
                    >
                        {overlapCount} pola tertumpuk
                    </p>
                )}
                <button
                    type="button"
                    onClick={onSampleArrange}
                    className="w-full cursor-pointer rounded-[2px] bg-[#DD3910] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                >
                    Auto Arrange
                </button>
                <button
                    type="button"
                    onClick={onResetCanvas}
                    className="w-full cursor-pointer rounded-[2px] border border-[#DCD7CA] bg-white px-3 py-2 text-xs font-medium text-[#252525] transition-colors hover:border-[#252525]"
                >
                    Reset Canvas
                </button>
                {statusMessage && (
                    <p className="pt-1 text-[10px] leading-snug text-[#6E6B64]">
                        {statusMessage}
                    </p>
                )}
            </div>
        </aside>
    );
}
