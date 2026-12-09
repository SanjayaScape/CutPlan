import type { EditorTool } from './types';

interface PatternEditorToolbarProps {
    activeTool: EditorTool;
    onSelectTool: (tool: EditorTool) => void;
    canUndo: boolean;
    canRedo: boolean;
    canDeleteSelected: boolean;
    canResetToOriginal: boolean;
    zoomPercent: number;
    showBoundingBox: boolean;
    onToggleBoundingBox: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onDeleteSelected: () => void;
    onResetToOriginal: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitToCanvas: () => void;
}

export function PatternEditorToolbar({
    activeTool,
    onSelectTool,
    canUndo,
    canRedo,
    canDeleteSelected,
    canResetToOriginal,
    zoomPercent,
    showBoundingBox,
    onToggleBoundingBox,
    onUndo,
    onRedo,
    onDeleteSelected,
    onResetToOriginal,
    onZoomIn,
    onZoomOut,
    onFitToCanvas,
}: PatternEditorToolbarProps) {
    const toolButtonClass = (tool: EditorTool) =>
        `inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            activeTool === tool
                ? 'border-[#DD3910] bg-[#DD3910] text-white'
                : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]'
        }`;

    const actionButtonClass =
        'inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525] disabled:cursor-not-allowed disabled:opacity-40';

    return (
        <div
            role="toolbar"
            aria-label="Polygon editing tools"
            className="flex flex-wrap items-center justify-between gap-2 rounded-t-[4px] border border-b-0 border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5"
        >
            {/* Primary Vertex & Redraw Tools */}
            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => onSelectTool('select')}
                    className={toolButtonClass('select')}
                    title="Pilih & geser titik vertex polygon"
                >
                    <span>1. Select / Move</span>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectTool('add')}
                    className={toolButtonClass('add')}
                    title="Klik pada garis tepi polygon untuk menyisipkan titik baru"
                >
                    <span>+ Add Vertex</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        if (activeTool === 'select' && canDeleteSelected) {
                            onDeleteSelected();
                        } else {
                            onSelectTool('delete');
                        }
                    }}
                    className={toolButtonClass('delete')}
                    title="Klik titik vertex untuk menghapusnya (minimal 3 titik)"
                >
                    <span>&minus; Delete Vertex</span>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectTool('draw')}
                    className={toolButtonClass('draw')}
                    title="Gambar ulang polygon baru dari awal"
                >
                    <span>Draw from Scratch</span>
                </button>

                <span
                    className="mx-1 hidden h-5 w-px bg-[#DFDACF] sm:inline-block"
                    aria-hidden="true"
                />

                {/* History Controls */}
                <button
                    type="button"
                    disabled={!canUndo}
                    onClick={onUndo}
                    className={actionButtonClass}
                    title="Undo perubahan geometri terakhir"
                >
                    <span>Undo</span>
                </button>

                <button
                    type="button"
                    disabled={!canRedo}
                    onClick={onRedo}
                    className={actionButtonClass}
                    title="Redo perubahan geometri"
                >
                    <span>Redo</span>
                </button>

                <button
                    type="button"
                    disabled={!canResetToOriginal}
                    onClick={onResetToOriginal}
                    className={actionButtonClass}
                    title="Kembalikan ke polygon hasil deteksi awal OpenCV"
                >
                    <span>Reset to AI Result</span>
                </button>
            </div>

            {/* Viewport & Navigation Tools */}
            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={onToggleBoundingBox}
                    className={`inline-flex cursor-pointer items-center rounded-[2px] border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        showBoundingBox
                            ? 'border-[#252525] bg-[#252525] text-white'
                            : 'border-[#DFDACF] bg-white text-[#6E6B64] hover:text-[#252525]'
                    }`}
                >
                    BBox
                </button>

                <button
                    type="button"
                    onClick={() => onSelectTool('pan')}
                    className={toolButtonClass('pan')}
                    title="Geser tampilan kanvas (Pan)"
                >
                    <span>Pan</span>
                </button>

                <div className="inline-flex items-center rounded-[2px] border border-[#DFDACF] bg-white">
                    <button
                        type="button"
                        onClick={onZoomOut}
                        aria-label="Zoom Out"
                        className="cursor-pointer px-2.5 py-1.5 text-xs font-bold text-[#252525] hover:bg-[#FAF8F2]"
                    >
                        &minus;
                    </button>
                    <span className="min-w-[3.25rem] border-x border-[#DFDACF] px-2 py-1.5 text-center text-[11px] font-semibold text-[#252525]">
                        {zoomPercent}%
                    </span>
                    <button
                        type="button"
                        onClick={onZoomIn}
                        aria-label="Zoom In"
                        className="cursor-pointer px-2.5 py-1.5 text-xs font-bold text-[#252525] hover:bg-[#FAF8F2]"
                    >
                        +
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onFitToCanvas}
                    className={actionButtonClass}
                    title="Sesuaikan gambar penuh pada area kanvas"
                >
                    <span>Fit to Canvas</span>
                </button>
            </div>
        </div>
    );
}
