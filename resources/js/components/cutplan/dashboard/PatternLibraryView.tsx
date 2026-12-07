import type { PatternCategoryId, PatternCategoryItem } from './types';

interface PatternLibraryViewProps {
    categories: PatternCategoryItem[];
    selectedCategoryId: PatternCategoryId | 'all';
    onSelectCategoryId: (id: PatternCategoryId | 'all') => void;
}

export function PatternLibraryView({
    categories,
    selectedCategoryId,
    onSelectCategoryId,
}: PatternLibraryViewProps) {
    const visibleCategories =
        selectedCategoryId === 'all'
            ? categories
            : categories.filter((cat) => cat.category === selectedCategoryId);

    return (
        <section aria-labelledby="library-view-heading" className="space-y-8">
            <div className="flex flex-col gap-4 border-b border-[#DFDACF] pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                        Garment Templates
                    </p>
                    <h1
                        id="library-view-heading"
                        className="mt-2 font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-5xl"
                    >
                        Pattern Library
                    </h1>
                    <p className="mt-2 text-sm text-[#6E6B64]">
                        Start with a pattern, then make it your own. Select a
                        block to preview pieces or open the nesting simulator.
                    </p>
                </div>

                <a
                    href={`/workspace${selectedCategoryId !== 'all' ? `?category=${selectedCategoryId}` : ''}`}
                    className="inline-flex shrink-0 items-center justify-center rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                >
                    Open Workspace &rarr;
                </a>
            </div>

            {/* Category filter bar */}
            <div
                role="tablist"
                aria-label="Filter pattern categories"
                className="flex flex-wrap items-center gap-2"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCategoryId === 'all'}
                    onClick={() => onSelectCategoryId('all')}
                    className={`cursor-pointer rounded-[2px] border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        selectedCategoryId === 'all'
                            ? 'border-[#DD3910] bg-[#DD3910] text-white'
                            : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]/40'
                    }`}
                >
                    All Categories
                </button>
                {categories.map((cat) => (
                    <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={selectedCategoryId === cat.category}
                        onClick={() => onSelectCategoryId(cat.category)}
                        className={`cursor-pointer rounded-[2px] border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            selectedCategoryId === cat.category
                                ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]/40'
                        }`}
                    >
                        {cat.name}
                    </button>
                ))}
            </div>

            <div className="space-y-6">
                {visibleCategories.map((category) => (
                    <article
                        key={category.id}
                        className="rounded-[4px] border border-[#DFDACF] bg-white p-6"
                    >
                        <div className="flex flex-col gap-3 border-b border-[#EFECE3] pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <span className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                                        Block #{category.number}
                                    </span>
                                    <span className="text-xs text-[#6E6B64]">
                                        &middot; {category.patternCount}{' '}
                                        patterns
                                    </span>
                                </div>
                                <h2 className="mt-1 font-sans text-xl font-bold text-[#252525]">
                                    {category.name}
                                </h2>
                                <p className="mt-0.5 text-xs text-[#6E6B64]">
                                    {category.subtitle}
                                </p>
                            </div>

                            <a
                                href={`/workspace?category=${category.id}`}
                                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-4 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910] sm:self-auto"
                            >
                                <span>Use in Workspace</span>
                                <span aria-hidden="true">&rarr;</span>
                            </a>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                            {category.samplePieces.map((piece) => (
                                <div
                                    key={piece.code}
                                    className="flex flex-col justify-between rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3"
                                >
                                    <div className="flex h-20 items-center justify-center">
                                        <svg
                                            viewBox="0 0 190 290"
                                            fill="none"
                                            className="h-full w-auto"
                                            aria-hidden="true"
                                        >
                                            <path
                                                d={piece.path}
                                                fill="#FFFFFF"
                                                stroke="#252525"
                                                strokeWidth={2.5}
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    </div>
                                    <div className="mt-2 border-t border-[#E5E1D6] pt-2">
                                        <p className="text-[10px] font-bold tracking-wider text-[#DD3910] uppercase">
                                            {piece.code}
                                        </p>
                                        <p className="truncate text-xs font-medium text-[#252525]">
                                            {piece.name}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
