import type { PatternCategoryItem } from './types';

interface PatternCategoryCardProps {
    category: PatternCategoryItem;
    onSelect: (category: PatternCategoryItem) => void;
}

export function PatternCategoryCard({
    category,
    onSelect,
}: PatternCategoryCardProps) {
    return (
        <button
            type="button"
            onClick={() => onSelect(category)}
            className="group flex w-full cursor-pointer flex-col justify-between rounded-[4px] border border-[#DFDACF] bg-white p-5 text-left transition-colors hover:border-[#DD3910] focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
        >
            <div>
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Block #{category.number}
                    </span>
                    <span className="text-[11px] font-medium text-[#6E6B64]">
                        {category.patternCount} patterns
                    </span>
                </div>

                <div className="mt-4 flex h-24 items-center justify-center rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] px-4">
                    <svg
                        viewBox="0 0 44 44"
                        fill="none"
                        className="h-14 w-14 transition-transform duration-200 group-hover:scale-105"
                        aria-hidden="true"
                    >
                        <path
                            d={category.previewPaths[0]}
                            fill="#FFFFFF"
                            stroke="#252525"
                            strokeWidth={1.5}
                            strokeLinejoin="round"
                            className="transition-colors group-hover:stroke-[#DD3910]"
                        />
                    </svg>
                </div>

                <h3 className="mt-4 font-sans text-base font-bold text-[#252525]">
                    {category.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6B64]">
                    {category.subtitle}
                </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#EFECE3] pt-3.5 text-xs">
                <span className="text-[#6E6B64]">
                    {category.pieceCount} base pieces
                </span>
                <span className="font-semibold text-[#DD3910] transition-transform group-hover:translate-x-0.5">
                    Explore &rarr;
                </span>
            </div>
        </button>
    );
}
