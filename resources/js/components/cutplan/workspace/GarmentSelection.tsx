import { useState } from 'react';
import { WORKSPACE_CATEGORIES } from './catalog';
import type { GarmentCategoryId, GarmentVariant } from './types';

interface GarmentSelectionProps {
    initialCategory?: GarmentCategoryId;
    selectedCounts: Record<string, number>;
    onChangeCounts: (next: Record<string, number>) => void;
    onBack: () => void;
    onStartWorkspace: () => void;
}

export function GarmentSelection({
    initialCategory = 'shirts',
    selectedCounts,
    onChangeCounts,
    onBack,
    onStartWorkspace,
}: GarmentSelectionProps) {
    const [activeCategoryId, setActiveCategoryId] =
        useState<GarmentCategoryId>(initialCategory);

    const activeCategory =
        WORKSPACE_CATEGORIES.find((cat) => cat.id === activeCategoryId) ??
        WORKSPACE_CATEGORIES[0];

    const allVariants = WORKSPACE_CATEGORIES.flatMap((cat) => cat.variants);

    const selectedEntries = allVariants
        .filter((variant) => (selectedCounts[variant.id] ?? 0) > 0)
        .map((variant) => ({
            variant,
            qty: selectedCounts[variant.id] ?? 0,
        }));

    const totalGarments = selectedEntries.reduce(
        (sum, entry) => sum + entry.qty,
        0,
    );
    const totalPieces = selectedEntries.reduce(
        (sum, entry) => sum + entry.qty * entry.variant.pieces.length,
        0,
    );

    const updateVariantQty = (variant: GarmentVariant, nextQty: number) => {
        const clamped = Math.max(0, Math.min(10, nextQty));
        const next = { ...selectedCounts };
        if (clamped === 0) {
            delete next[variant.id];
        } else {
            next[variant.id] = clamped;
        }
        onChangeCounts(next);
    };

    return (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8">
            {/* Left — Categories & Variants */}
            <div className="space-y-6 rounded-[4px] border border-[#DFDACF] bg-white p-6 sm:p-8 lg:col-span-8">
                <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Step 02 &middot; Initial Patterns
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-4xl">
                        Select Garment Patterns
                    </h2>
                    <p className="mt-1.5 text-sm text-[#6E6B64]">
                        Pick one or more garment designs across categories. Each
                        design adds its required pattern pieces to your
                        workspace.
                    </p>
                </div>

                {/* Category tabs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {WORKSPACE_CATEGORIES.map((category) => {
                        const isActive = category.id === activeCategoryId;
                        const categorySelectedCount = category.variants.reduce(
                            (sum, v) => sum + (selectedCounts[v.id] ?? 0),
                            0,
                        );
                        return (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => setActiveCategoryId(category.id)}
                                className={`flex cursor-pointer flex-col items-start justify-between rounded-[4px] border p-3.5 text-left transition-colors ${
                                    isActive
                                        ? 'border-[#DD3910] bg-[#FFF4F0]'
                                        : 'border-[#DFDACF] bg-[#FAF8F2] hover:border-[#252525]/40'
                                }`}
                            >
                                <div className="flex w-full items-center justify-between">
                                    <span className="text-[10px] font-semibold tracking-widest text-[#DD3910] uppercase">
                                        {category.number}
                                    </span>
                                    {categorySelectedCount > 0 && (
                                        <span className="rounded-[2px] bg-[#DD3910] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                                            {categorySelectedCount}
                                        </span>
                                    )}
                                </div>

                                <div className="my-2.5 flex h-10 w-full items-center justify-center">
                                    <svg
                                        viewBox="0 0 44 44"
                                        fill="none"
                                        className="h-9 w-9"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d={category.previewPath}
                                            fill="#FFFFFF"
                                            stroke={
                                                isActive ? '#DD3910' : '#252525'
                                            }
                                            strokeWidth={1.6}
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </div>

                                <span className="text-sm font-bold text-[#252525]">
                                    {category.name}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Variants inside active category */}
                <div className="space-y-3 border-t border-[#EFECE3] pt-5">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                            {activeCategory.name} Designs (
                            {activeCategory.variants.length})
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {activeCategory.variants.map((variant) => {
                            const qty = selectedCounts[variant.id] ?? 0;
                            const isSelected = qty > 0;
                            return (
                                <div
                                    key={variant.id}
                                    className={`flex flex-col justify-between rounded-[4px] border p-4 transition-colors ${
                                        isSelected
                                            ? 'border-[#DD3910] bg-[#FFF4F0]/55'
                                            : 'border-[#DFDACF] bg-[#FAF8F2]'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h4 className="text-sm font-bold text-[#252525]">
                                                    {variant.name}
                                                </h4>
                                                <p className="mt-0.5 text-xs text-[#6E6B64]">
                                                    {variant.description}
                                                </p>
                                            </div>
                                            <span className="shrink-0 rounded-[2px] border border-[#DFDACF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6E6B64]">
                                                {variant.pieces.length} pcs
                                            </span>
                                        </div>

                                        {/* Mini piece silhouette strip */}
                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            {variant.pieces
                                                .slice(0, 6)
                                                .map((piece) => (
                                                    <div
                                                        key={piece.id}
                                                        title={piece.name}
                                                        className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#E5E1D6] bg-white p-1"
                                                    >
                                                        <svg
                                                            viewBox={`0 0 ${piece.width} ${piece.height}`}
                                                            className="max-h-full max-w-full"
                                                            aria-hidden="true"
                                                        >
                                                            <path
                                                                d={piece.path}
                                                                fill="#FAF8F2"
                                                                stroke={
                                                                    isSelected
                                                                        ? '#DD3910'
                                                                        : '#252525'
                                                                }
                                                                strokeWidth={4}
                                                                strokeLinejoin="round"
                                                            />
                                                        </svg>
                                                    </div>
                                                ))}
                                        </div>
                                        <p className="mt-2 truncate text-[11px] text-[#6E6B64]">
                                            {variant.pieces
                                                .map((p) => p.name)
                                                .join(' · ')}
                                        </p>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E1D6] pt-3">
                                        {isSelected ? (
                                            <>
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        aria-label={`Decrease ${variant.name} quantity`}
                                                        onClick={() =>
                                                            updateVariantQty(
                                                                variant,
                                                                qty - 1,
                                                            )
                                                        }
                                                        className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white text-xs font-bold text-[#252525] hover:border-[#DD3910]"
                                                    >
                                                        &minus;
                                                    </button>
                                                    <span className="min-w-[24px] text-center text-xs font-bold text-[#252525] tabular-nums">
                                                        {qty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Increase ${variant.name} quantity`}
                                                        onClick={() =>
                                                            updateVariantQty(
                                                                variant,
                                                                qty + 1,
                                                            )
                                                        }
                                                        className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white text-xs font-bold text-[#252525] hover:border-[#DD3910]"
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateVariantQty(
                                                            variant,
                                                            0,
                                                        )
                                                    }
                                                    className="cursor-pointer text-xs font-semibold text-[#DD3910] hover:underline"
                                                >
                                                    Deselect
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateVariantQty(variant, 1)
                                                }
                                                className="w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                                            >
                                                + Select Design
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Right — Summary & Enter Workspace */}
            <aside className="flex flex-col justify-between rounded-[4px] border border-[#DFDACF] bg-[#FAF8F2] p-6 sm:p-7 lg:col-span-4">
                <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Project Summary
                    </p>
                    <h3 className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase">
                        Selected Garments
                    </h3>

                    {selectedEntries.length > 0 ? (
                        <ul className="mt-5 space-y-2.5">
                            {selectedEntries.map(({ variant, qty }) => (
                                <li
                                    key={variant.id}
                                    className="flex items-center justify-between gap-3 rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-[#252525]">
                                            {variant.name}
                                        </p>
                                        <p className="text-[11px] text-[#6E6B64]">
                                            {qty} &times;{' '}
                                            {variant.pieces.length} pieces
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateVariantQty(variant, 0)
                                        }
                                        className="cursor-pointer text-[11px] font-semibold text-[#DD3910] hover:underline"
                                    >
                                        Remove
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-5 rounded-[2px] border border-dashed border-[#C9C2B2] bg-white/70 p-4 text-xs leading-relaxed text-[#6E6B64]">
                            No garment designs selected yet. Select at least one
                            design on the left, or enter the workspace and add
                            patterns from the Pattern Library later.
                        </p>
                    )}
                </div>

                <div className="mt-8 space-y-4 border-t border-[#DFDACF] pt-5">
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                            <dt className="text-[#6E6B64]">Garments</dt>
                            <dd className="mt-0.5 text-sm font-bold text-[#252525]">
                                {totalGarments}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[#6E6B64]">Pattern Pieces</dt>
                            <dd className="mt-0.5 text-sm font-bold text-[#DD3910]">
                                {totalPieces} pcs
                            </dd>
                        </div>
                    </dl>

                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={onStartWorkspace}
                            className="w-full cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            Start Workspace &rarr;
                        </button>
                        <button
                            type="button"
                            onClick={onBack}
                            className="w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-5 py-2.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]/40"
                        >
                            &larr; Back to Fabric Setup
                        </button>
                    </div>
                </div>
            </aside>
        </div>
    );
}
