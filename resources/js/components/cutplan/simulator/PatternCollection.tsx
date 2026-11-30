import type { GarmentFolder, PatternTemplate } from './patternCatalog';

interface PatternCollectionProps {
    folder: GarmentFolder;
    selectedTemplateIds: string[];
    onToggleTemplate: (templateId: string) => void;
    onSelectAll: (folder: GarmentFolder) => void;
    onClearSelection: () => void;
    onAddSelected: (templates: PatternTemplate[]) => void;
}

export function PatternCollection({
    folder,
    selectedTemplateIds,
    onToggleTemplate,
    onSelectAll,
    onClearSelection,
    onAddSelected,
}: PatternCollectionProps) {
    const selectedTemplates = folder.pieces.filter((piece) =>
        selectedTemplateIds.includes(piece.id),
    );

    return (
        <div className="mt-4 border border-[#DFDACF] bg-white p-4">
            <div className="flex flex-col gap-3 border-b border-[#ECE8DD] pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-[#DD3910] uppercase">
                        {folder.number} &mdash; Pattern Set
                    </p>
                    <h3 className="mt-0.5 text-sm font-bold text-[#252525]">
                        Koleksi Pola {folder.name} ({folder.pieces.length}{' '}
                        komponen)
                    </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onSelectAll(folder)}
                        className="rounded-[2px] border border-[#DCD7CA] px-2.5 py-1 text-[11px] font-medium text-[#252525] hover:border-[#252525]"
                    >
                        Pilih Semua
                    </button>
                    {selectedTemplates.length > 0 && (
                        <button
                            type="button"
                            onClick={onClearSelection}
                            className="rounded-[2px] border border-[#DCD7CA] px-2.5 py-1 text-[11px] font-medium text-[#6E6B64] hover:text-[#252525]"
                        >
                            Reset Pilihan
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={selectedTemplates.length === 0}
                        onClick={() => onAddSelected(selectedTemplates)}
                        className="rounded-[2px] bg-[#DD3910] px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:cursor-not-allowed disabled:bg-[#D8D3C6] disabled:text-[#6E6B64]"
                    >
                        Tambah ke Kanvas ({selectedTemplates.length})
                    </button>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
                {folder.pieces.map((piece) => {
                    const checked = selectedTemplateIds.includes(piece.id);
                    return (
                        <button
                            key={piece.id}
                            type="button"
                            onClick={() => onToggleTemplate(piece.id)}
                            aria-pressed={checked}
                            className={`flex flex-col items-start justify-between rounded-[4px] border p-2.5 text-left transition-colors ${
                                checked
                                    ? 'border-[#DD3910] bg-[#FFF4F0]'
                                    : 'border-[#E5E1D6] bg-[#FAF8F2] hover:border-[#C9C2B2]'
                            }`}
                        >
                            <div className="flex w-full items-center justify-between">
                                <span className="text-[10px] font-semibold text-[#6E6B64]">
                                    {piece.code}
                                </span>
                                <span
                                    className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border text-[9px] font-bold ${
                                        checked
                                            ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                            : 'border-[#CFC9BA] bg-white text-transparent'
                                    }`}
                                >
                                    ✓
                                </span>
                            </div>

                            <div className="my-2 flex h-12 w-full items-center justify-center">
                                <svg
                                    viewBox={`0 0 ${piece.width} ${piece.height}`}
                                    className="max-h-full max-w-full"
                                    aria-hidden="true"
                                >
                                    <path
                                        d={piece.path}
                                        fill="#FFFFFF"
                                        stroke={checked ? '#DD3910' : '#252525'}
                                        strokeWidth={3.5}
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </div>

                            <span className="text-xs font-semibold text-[#252525]">
                                {piece.name}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
