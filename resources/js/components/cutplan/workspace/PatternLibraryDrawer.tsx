import { useState } from 'react';
import { WORKSPACE_CATEGORIES } from './catalog';
import type {
    GarmentCategoryId,
    GarmentVariant,
    WorkspacePatternTemplate,
} from './types';

interface PatternLibraryDrawerProps {
    open: boolean;
    onClose: () => void;
    onAddPieces: (
        templates: WorkspacePatternTemplate[],
        destination: 'canvas' | 'tray',
    ) => void;
}

export function PatternLibraryDrawer({
    open,
    onClose,
    onAddPieces,
}: PatternLibraryDrawerProps) {
    const [activeCategoryId, setActiveCategoryId] =
        useState<GarmentCategoryId>('shirts');
    const [selectedVariantId, setSelectedVariantId] = useState<string>(
        WORKSPACE_CATEGORIES[0].variants[0].id,
    );
    const [selectedPieceIds, setSelectedPieceIds] = useState<string[]>(
        WORKSPACE_CATEGORIES[0].variants[0].pieces.map((p) => p.id),
    );
    const [quantity, setQuantity] = useState(1);

    if (!open) {
        return null;
    }

    const activeCategory =
        WORKSPACE_CATEGORIES.find((c) => c.id === activeCategoryId) ??
        WORKSPACE_CATEGORIES[0];

    const activeVariant: GarmentVariant =
        activeCategory.variants.find((v) => v.id === selectedVariantId) ??
        activeCategory.variants[0];

    const handleCategorySelect = (catId: GarmentCategoryId) => {
        setActiveCategoryId(catId);
        const cat =
            WORKSPACE_CATEGORIES.find((c) => c.id === catId) ??
            WORKSPACE_CATEGORIES[0];
        const firstVariant = cat.variants[0];
        setSelectedVariantId(firstVariant.id);
        setSelectedPieceIds(firstVariant.pieces.map((p) => p.id));
    };

    const handleVariantSelect = (variant: GarmentVariant) => {
        setSelectedVariantId(variant.id);
        setSelectedPieceIds(variant.pieces.map((p) => p.id));
    };

    const togglePiece = (id: string) => {
        setSelectedPieceIds((prev) =>
            prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
        );
    };

    const handleAdd = (destination: 'canvas' | 'tray') => {
        const chosen = activeVariant.pieces.filter((p) =>
            selectedPieceIds.includes(p.id),
        );
        if (chosen.length === 0) {
            return;
        }
        const repeated: WorkspacePatternTemplate[] = [];
        for (let i = 0; i < quantity; i++) {
            repeated.push(...chosen);
        }
        onAddPieces(repeated, destination);
        onClose();
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ws-pattern-library-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9]">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#DFDACF] bg-[#FAF8F2] px-6 py-4">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            Workspace Pattern Library
                        </p>
                        <h2
                            id="ws-pattern-library-title"
                            className="mt-0.5 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                        >
                            Add Garment Patterns
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] hover:border-[#DD3910]"
                    >
                        Close
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 space-y-5 overflow-y-auto p-6">
                    {/* Categories */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {WORKSPACE_CATEGORIES.map((cat) => {
                            const active = cat.id === activeCategory.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => handleCategorySelect(cat.id)}
                                    className={`flex cursor-pointer items-center gap-3 rounded-[2px] border p-3 text-left transition-colors ${
                                        active
                                            ? 'border-[#DD3910] bg-[#FFF4F0]'
                                            : 'border-[#DFDACF] bg-white hover:border-[#252525]/40'
                                    }`}
                                >
                                    <svg
                                        viewBox="0 0 44 44"
                                        fill="none"
                                        className="h-8 w-8 shrink-0"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d={cat.previewPath}
                                            fill="#FAF8F2"
                                            stroke={
                                                active ? '#DD3910' : '#252525'
                                            }
                                            strokeWidth={1.6}
                                        />
                                    </svg>
                                    <div>
                                        <p className="text-[10px] font-semibold text-[#6E6B64]">
                                            {cat.number}
                                        </p>
                                        <p className="text-xs font-bold text-[#252525]">
                                            {cat.name}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Design variants */}
                    <div>
                        <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                            Design Variants
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {activeCategory.variants.map((variant) => {
                                const isSel = variant.id === activeVariant.id;
                                return (
                                    <button
                                        key={variant.id}
                                        type="button"
                                        onClick={() =>
                                            handleVariantSelect(variant)
                                        }
                                        className={`cursor-pointer rounded-[2px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                            isSel
                                                ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                                : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]'
                                        }`}
                                    >
                                        {variant.name} ({variant.pieces.length})
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Individual pattern pieces */}
                    <div className="rounded-[4px] border border-[#DFDACF] bg-white p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE3] pb-3">
                            <div>
                                <h3 className="text-sm font-bold text-[#252525]">
                                    {activeVariant.name}
                                </h3>
                                <p className="text-xs text-[#6E6B64]">
                                    {activeVariant.description}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedPieceIds(
                                            activeVariant.pieces.map(
                                                (p) => p.id,
                                            ),
                                        )
                                    }
                                    className="cursor-pointer font-semibold text-[#DD3910] hover:underline"
                                >
                                    Select All
                                </button>
                                <span className="text-[#DFDACF]">|</span>
                                <button
                                    type="button"
                                    onClick={() => setSelectedPieceIds([])}
                                    className="cursor-pointer font-medium text-[#6E6B64] hover:text-[#252525]"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
                            {activeVariant.pieces.map((piece) => {
                                const checked = selectedPieceIds.includes(
                                    piece.id,
                                );
                                return (
                                    <button
                                        key={piece.id}
                                        type="button"
                                        onClick={() => togglePiece(piece.id)}
                                        aria-pressed={checked}
                                        className={`flex cursor-pointer flex-col justify-between rounded-[2px] border p-2.5 text-left transition-colors ${
                                            checked
                                                ? 'border-[#DD3910] bg-[#FFF4F0]'
                                                : 'border-[#EFECE3] bg-[#FAF8F2] hover:border-[#C9C2B2]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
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
                                                &#10003;
                                            </span>
                                        </div>
                                        <div className="my-2 flex h-12 items-center justify-center">
                                            <svg
                                                viewBox={`0 0 ${piece.width} ${piece.height}`}
                                                className="max-h-full max-w-full"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    d={piece.path}
                                                    fill="#FFFFFF"
                                                    stroke={
                                                        checked
                                                            ? '#DD3910'
                                                            : '#252525'
                                                    }
                                                    strokeWidth={4}
                                                />
                                            </svg>
                                        </div>
                                        <span className="truncate text-xs font-semibold text-[#252525]">
                                            {piece.name}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DFDACF] bg-[#FAF8F2] px-6 py-4">
                    <div className="flex items-center gap-3 text-xs">
                        <label
                            htmlFor="lib-qty"
                            className="font-semibold text-[#252525]"
                        >
                            Sets / Quantity:
                        </label>
                        <div className="inline-flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() =>
                                    setQuantity((q) => Math.max(1, q - 1))
                                }
                                className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white font-bold"
                            >
                                &minus;
                            </button>
                            <span
                                id="lib-qty"
                                className="w-7 text-center font-bold tabular-nums"
                            >
                                {quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setQuantity((q) => Math.min(5, q + 1))
                                }
                                className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white font-bold"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            disabled={selectedPieceIds.length === 0}
                            onClick={() => handleAdd('tray')}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            Add to Pattern Tray (
                            {selectedPieceIds.length * quantity})
                        </button>
                        <button
                            type="button"
                            disabled={selectedPieceIds.length === 0}
                            onClick={() => handleAdd('canvas')}
                            className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            Add to Canvas ({selectedPieceIds.length * quantity})
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
