import { PatternCategoryCard } from './PatternCategoryCard';
import type { PatternCategoryItem } from './types';

interface PatternLibraryPreviewProps {
    categories: PatternCategoryItem[];
    onSelectCategory: (category: PatternCategoryItem) => void;
    onBrowseAll: () => void;
}

export function PatternLibraryPreview({
    categories,
    onSelectCategory,
    onBrowseAll,
}: PatternLibraryPreviewProps) {
    return (
        <section aria-labelledby="pattern-library-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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

                <button
                    type="button"
                    onClick={onBrowseAll}
                    className="cursor-pointer self-start text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline sm:self-auto"
                >
                    Browse all categories &rarr;
                </button>
            </div>

            {categories.length > 0 ? (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {categories.map((category) => (
                        <PatternCategoryCard
                            key={category.id}
                            category={category}
                            onSelect={onSelectCategory}
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-6 rounded-[4px] border border-dashed border-[#C9C2B2] bg-[#FAF8F2] px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-[#252525]">
                        No pattern categories available.
                    </p>
                </div>
            )}
        </section>
    );
}
