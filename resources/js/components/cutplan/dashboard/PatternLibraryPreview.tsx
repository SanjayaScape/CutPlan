import { PatternCategoryCard } from './PatternCategoryCard';
import type { PatternCategoryItem, PatternFilterId } from './types';

interface PatternLibraryPreviewProps {
    categories: PatternCategoryItem[];
    totalCount?: number;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    activeFilter: PatternFilterId;
    onFilterChange: (filter: PatternFilterId) => void;
    onSelectCategory: (category: PatternCategoryItem) => void;
    onEditCategory?: (category: PatternCategoryItem) => void;
    onDeleteCategory?: (category: PatternCategoryItem) => void;
    onTogglePinCategory?: (category: PatternCategoryItem) => void;
    onAddPattern: () => void;
}

const PATTERN_FILTERS: Array<{
    id: PatternFilterId;
    label: string;
}> = [
    { id: 'all', label: 'All' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'shirts', label: 'Shirts' },
    { id: 'trousers', label: 'Trousers' },
    { id: 'hoodies', label: 'Hoodies' },
    { id: 'jackets', label: 'Jackets' },
    { id: 'custom', label: 'Custom' },
];

export function PatternLibraryPreview({
    categories,
    totalCount = categories.length,
    searchQuery,
    onSearchChange,
    activeFilter,
    onFilterChange,
    onSelectCategory,
    onEditCategory,
    onDeleteCategory,
    onTogglePinCategory,
    onAddPattern,
}: PatternLibraryPreviewProps) {
    const hasFilter = searchQuery.trim() !== '' || activeFilter !== 'all';
    return (
        <section aria-labelledby="pattern-library-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2
                        id="pattern-library-heading"
                        className="font-sans text-2xl font-bold tracking-tight text-[#252525]"
                    >
                        Pattern Library
                    </h2>
                    <p className="mt-1 text-sm text-[#6E6B64]">
                        Start with a pattern, then make it your own.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search patterns..."
                            aria-label="Search pattern library"
                            className="w-48 rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs text-[#252525] placeholder:text-[#6E6B64]/70 focus:border-[#DD3910] focus:outline-none sm:w-52"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={onAddPattern}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[2px] bg-[#DD3910] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        + Add New Pattern
                    </button>
                </div>
            </div>

            <div
                role="tablist"
                aria-label="Filter pattern categories"
                className="mt-4 flex flex-wrap items-center gap-2"
            >
                {PATTERN_FILTERS.map((filter) => (
                    <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === filter.id}
                        onClick={() => onFilterChange(filter.id)}
                        className={`cursor-pointer rounded-[2px] border px-3 py-1 text-xs font-semibold transition-colors ${
                            activeFilter === filter.id
                                ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]/40'
                        }`}
                    >
                        {filter.label}
                    </button>
                ))}
            </div>

            {categories.length > 0 ? (
                <div className="mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3">
                    {categories.map((category) => (
                        <PatternCategoryCard
                            key={category.id}
                            category={category}
                            onSelect={onSelectCategory}
                            onEdit={onEditCategory}
                            onDelete={onDeleteCategory}
                            onTogglePin={onTogglePinCategory}
                            className="w-full shrink-0 snap-start md:w-[calc((100%-1.25rem)/2)] xl:w-[calc((100%-2.5rem)/3)]"
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-6 rounded-[4px] border border-dashed border-[#C9C2B2] bg-[#FAF8F2] px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-[#252525]">
                        {hasFilter && totalCount > 0
                            ? 'No patterns match the current filter.'
                            : 'No patterns in your library yet.'}
                    </p>
                    {hasFilter && totalCount > 0 ? (
                        <button
                            type="button"
                            onClick={() => {
                                onSearchChange('');
                                onFilterChange('all');
                            }}
                            className="mt-3 cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#DD3910]"
                        >
                            Reset Filters
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={onAddPattern}
                            className="mt-3 cursor-pointer rounded-[2px] bg-[#DD3910] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            + Add New Pattern
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}
