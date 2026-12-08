import { useEffect, useRef, useState } from 'react';
import type { PatternCategoryItem } from './types';

interface PatternCategoryCardProps {
    category: PatternCategoryItem;
    onSelect: (category: PatternCategoryItem) => void;
    onEdit?: (category: PatternCategoryItem) => void;
    onDelete?: (category: PatternCategoryItem) => void;
    onTogglePin?: (category: PatternCategoryItem) => void;
    className?: string;
}

export function PatternCategoryCard({
    category,
    onSelect,
    onEdit,
    onDelete,
    onTogglePin,
    className = '',
}: PatternCategoryCardProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!menuOpen) {
            return;
        }
        const handleOutside = (event: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [menuOpen]);

    const showActions = Boolean(
        category.isCustom && category.numericId && (onEdit || onDelete),
    );

    return (
        <article
            className={`group flex w-full flex-col justify-between overflow-hidden rounded-[4px] border border-[#DFDACF] bg-white transition-colors hover:border-[#DD3910] ${className}`}
        >
            <button
                type="button"
                onClick={() => onSelect(category)}
                aria-label={`Open ${category.name} in workspace`}
                className="relative block w-full cursor-pointer overflow-hidden border-b border-[#EFECE3] bg-[#FAF8F2] px-5 py-6 text-left focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none focus-visible:ring-inset"
            >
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
                    <div className="flex items-center gap-1.5">
                        {category.pinned && (
                            <span className="rounded-[2px] border border-[#DD3910]/35 bg-[#FFF4F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#DD3910]">
                                Pinned
                            </span>
                        )}
                        <span className="text-[11px] font-medium text-[#6E6B64]">
                            {category.patternCount} patterns
                        </span>
                    </div>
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
            </button>

            <div className="flex flex-1 flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="truncate font-sans text-base font-bold text-[#252525]">
                            <button
                                type="button"
                                onClick={() => onSelect(category)}
                                className="cursor-pointer text-left hover:text-[#DD3910] focus-visible:underline focus-visible:outline-none"
                            >
                                {category.name}
                            </button>
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6E6B64]">
                            {category.subtitle}
                        </p>
                    </div>

                    {showActions && (
                        <div className="relative shrink-0" ref={menuRef}>
                            <button
                                type="button"
                                onClick={() => setMenuOpen((prev) => !prev)}
                                aria-expanded={menuOpen}
                                aria-label={`Pattern options for ${category.name}`}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] text-[#6E6B64] transition-colors hover:bg-[#FAF8F2] hover:text-[#252525]"
                            >
                                <svg
                                    viewBox="0 0 16 16"
                                    fill="currentColor"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                >
                                    <circle cx="3" cy="8" r="1.3" />
                                    <circle cx="8" cy="8" r="1.3" />
                                    <circle cx="13" cy="8" r="1.3" />
                                </svg>
                            </button>

                            {menuOpen && (
                                <div
                                    role="menu"
                                    className="absolute right-0 z-20 mt-1 w-32 rounded-[2px] border border-[#DFDACF] bg-white py-1 shadow-sm"
                                >
                                    {onTogglePin && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onTogglePin(category);
                                            }}
                                            className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                                        >
                                            {category.pinned
                                                ? 'Unpin'
                                                : 'Pin Pattern'}
                                        </button>
                                    )}
                                    {onEdit && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onEdit(category);
                                            }}
                                            className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                                        >
                                            Edit
                                        </button>
                                    )}
                                    {onDelete && (
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onDelete(category);
                                            }}
                                            className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#DD3910] hover:bg-[#FFF4F0]"
                                        >
                                            Delete
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFECE3] pt-4 text-xs">
                    <button
                        type="button"
                        onClick={() => onSelect(category)}
                        className="cursor-pointer font-semibold text-[#DD3910] transition-transform group-hover:translate-x-0.5"
                    >
                        Explore &rarr;
                    </button>

                    <div className="flex items-center gap-2.5">
                        <span className="text-[#6E6B64]">
                            {category.pieceCount} pcs
                        </span>
                        {onTogglePin && (
                            <button
                                type="button"
                                onClick={() => onTogglePin(category)}
                                aria-pressed={Boolean(category.pinned)}
                                aria-label={
                                    category.pinned
                                        ? `Unpin ${category.name}`
                                        : `Pin ${category.name}`
                                }
                                className={`cursor-pointer rounded-[2px] border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                    category.pinned
                                        ? 'border-[#DD3910]/40 bg-[#FFF4F0] text-[#DD3910]'
                                        : 'border-[#DFDACF] bg-[#FAF8F2] text-[#6E6B64] hover:border-[#252525]/30 hover:text-[#252525]'
                                }`}
                            >
                                {category.pinned ? 'Pinned' : 'Pin'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
