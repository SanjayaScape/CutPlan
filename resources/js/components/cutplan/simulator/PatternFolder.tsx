import type { GarmentFolder } from './patternCatalog';

interface PatternFolderProps {
    folder: GarmentFolder;
    isActive: boolean;
    onSelect: (folder: GarmentFolder) => void;
}

export function PatternFolder({
    folder,
    isActive,
    onSelect,
}: PatternFolderProps) {
    return (
        <button
            type="button"
            onClick={() => onSelect(folder)}
            aria-expanded={isActive}
            className={`flex w-full items-start justify-between gap-3 rounded-[4px] border p-4 text-left transition-colors ${
                isActive
                    ? 'border-[#DD3910] bg-white'
                    : 'border-[#E2DDD1] bg-[#FAF8F2] hover:border-[#C9C2B2] hover:bg-white'
            }`}
        >
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <span
                        className={`text-[10px] font-semibold tracking-[0.1em] uppercase ${
                            isActive ? 'text-[#DD3910]' : 'text-[#6E6B64]'
                        }`}
                    >
                        {folder.number}
                    </span>
                    <span className="text-[10px] text-[#6E6B64]">
                        &bull; {folder.pieces.length} pcs
                    </span>
                </div>

                <p className="mt-1 font-sans text-sm font-bold text-[#252525]">
                    {folder.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6B64]">
                    {folder.subtitle}
                </p>
            </div>

            <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-[2px] border border-[#E5E1D6] bg-[#F3F1E9] p-1.5">
                <svg
                    viewBox="0 0 44 44"
                    fill="none"
                    className="h-full w-full"
                    aria-hidden="true"
                >
                    <path
                        d={folder.previewPaths[0]}
                        fill="#FFFFFF"
                        stroke={isActive ? '#DD3910' : '#252525'}
                        strokeWidth={1.6}
                    />
                </svg>
            </div>
        </button>
    );
}
