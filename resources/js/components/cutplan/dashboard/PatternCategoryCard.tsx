import type { PatternCategoryItem } from './types';

interface PatternCategoryCardProps {
    category: PatternCategoryItem;
    onSelect: (category: PatternCategoryItem) => void;
    className?: string;
}

export function PatternCategoryCard({
    category,
    onSelect,
    className = '',
}: PatternCategoryCardProps) {
    return (
        <button
            type="button"
            onClick={() => onSelect(category)}
            className={`group flex w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[4px] border border-[#DFDACF] bg-white text-left transition-colors hover:border-[#DD3910] focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none ${className}`}
        >
            <div className="relative w-full overflow-hidden border-b border-[#EFECE3] bg-[#FAF8F2] px-5 py-6">
                <div
                    className="pointer-events-none absolute inset-0 opacity-45"
                    aria-hidden="true"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #E7E2D6 1px, transparent 1px), linear-gradient(to bottom, #E7E2D6 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                    }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Block #{category.number}
                    </span>
                    <span className="text-[11px] font-medium text-[#6E6B64]">
                        {category.patternCount} patterns
                    </span>
                </div>

                <div className="relative z-10 mt-4 flex h-24 items-center justify-center">
                    {category.customImageUrl ? (
                        <img
                            src={category.customImageUrl}
                            alt={category.name}
                            className="h-20 w-auto max-w-full object-contain transition-transform duration-200 group-hover:-translate-y-0.5"
                        />
                    ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-[2px] border border-[#DFDACF] bg-white/95 p-2.5 transition-transform duration-200 group-hover:-translate-y-0.5">
                            <svg
                                viewBox="0 0 44 44"
                                fill="none"
                                className="h-full w-full"
                                aria-hidden="true"
                            >
                                <path
                                    d={category.previewPaths[0]}
                                    fill="#FFF4F0"
                                    stroke="#252525"
                                    strokeWidth={1.5}
                                    strokeLinejoin="round"
                                    className="transition-colors group-hover:stroke-[#DD3910]"
                                />
                            </svg>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                    <h3 className="truncate font-sans text-base font-bold text-[#252525]">
                        {category.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6E6B64]">
                        {category.subtitle}
                    </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFECE3] pt-4 text-xs">
                    <span className="text-[#6E6B64]">
                        {category.pieceCount} base pieces
                    </span>
                    <span className="font-semibold text-[#DD3910] transition-transform group-hover:translate-x-0.5">
                        Explore &rarr;
                    </span>
                </div>
            </div>
        </button>
    );
}
