import { Link } from '@inertiajs/react';
import { GarmentModelStatusBadge } from './PatternProcessingStatusBadge';
import type { GarmentModel } from './types';

interface GarmentModelCardProps {
    model: GarmentModel;
    onEdit: (model: GarmentModel) => void;
    onDelete: (model: GarmentModel) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
    shirts: 'Shirts',
    trousers: 'Trousers',
    hoodies: 'Hoodies',
    jackets: 'Jackets',
    dresses: 'Dresses',
    custom: 'Custom Apparel',
};

export function GarmentModelCard({
    model,
    onEdit,
    onDelete,
}: GarmentModelCardProps) {
    const categoryLabel = model.category
        ? (CATEGORY_LABELS[model.category] ?? model.category)
        : 'Uncategorized';

    const progressPercent =
        model.pattern_count > 0
            ? Math.round(
                  (model.confirmed_pattern_count / model.pattern_count) * 100,
              )
            : 0;

    return (
        <article className="group flex flex-col justify-between overflow-hidden rounded-[4px] border border-[#DFDACF] bg-white transition-colors hover:border-[#DD3910]">
            {/* Top Technical Blueprint Thumbnail */}
            <div>
                <div className="relative border-b border-[#EFECE3] bg-[#FAF8F2] px-5 py-5">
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
                            {categoryLabel}
                        </span>
                        <GarmentModelStatusBadge status={model.status} />
                    </div>

                    <Link
                        href={`/garment-models/${model.id}`}
                        className="relative z-10 mt-4 flex h-24 items-center justify-center gap-3 focus-visible:outline-none"
                        aria-label={`Open ${model.name}`}
                    >
                        {model.preview_paths.map((path, index) => (
                            <svg
                                key={`${model.id}-preview-${index}`}
                                viewBox="0 0 44 44"
                                fill="none"
                                className="h-16 w-16 transition-transform duration-200 group-hover:-translate-y-0.5"
                                aria-hidden="true"
                            >
                                <path
                                    d={path}
                                    fill="#FFFFFF"
                                    stroke="#252525"
                                    strokeWidth={1.5}
                                    strokeLinejoin="round"
                                    className="transition-colors group-hover:stroke-[#DD3910]"
                                />
                            </svg>
                        ))}
                    </Link>
                </div>

                {/* Body */}
                <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <Link
                            href={`/garment-models/${model.id}`}
                            className="font-sans text-lg font-bold tracking-tight text-[#252525] transition-colors hover:text-[#DD3910]"
                        >
                            {model.name}
                        </Link>
                    </div>

                    <p className="mt-1.5 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-[#6E6B64]">
                        {model.description ??
                            'Belum ada deskripsi model pakaian.'}
                    </p>

                    {/* Pattern Confirmation Progress */}
                    <div className="mt-4 rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#6E6B64]">
                                Pattern Confirmed
                            </span>
                            <span className="font-bold text-[#252525]">
                                {model.confirmed_pattern_count} /{' '}
                                {model.pattern_count} pattern
                            </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#E6E1D5]">
                            <div
                                className={`h-full transition-all duration-300 ${
                                    model.status === 'ready'
                                        ? 'bg-[#2F6B48]'
                                        : 'bg-[#DD3910]'
                                }`}
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#6E6B64]">
                            <span>
                                Total potongan: {model.total_piece_quantity} pcs
                            </span>
                            {model.processing_pattern_count > 0 ? (
                                <span className="font-semibold text-[#DD3910]">
                                    {model.processing_pattern_count} sedang
                                    diproses
                                </span>
                            ) : model.failed_pattern_count > 0 ? (
                                <span className="font-semibold text-[#A82819]">
                                    {model.failed_pattern_count} perlu perhatian
                                </span>
                            ) : (
                                <span>Dibuat {model.created_label}</span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-[#EFECE3] bg-[#FAF8F2]/60 px-5 py-3">
                <span className="text-[11px] text-[#6E6B64]">
                    Diperbarui {model.updated_label}
                </span>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onEdit(model)}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-xs font-medium text-[#252525] transition-colors hover:border-[#252525]"
                    >
                        Edit
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(model)}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-xs font-medium text-[#A82819] transition-colors hover:border-[#A82819] hover:bg-[#FDF0EE]"
                    >
                        Hapus
                    </button>
                    <Link
                        href={`/garment-models/${model.id}`}
                        className="inline-flex items-center rounded-[2px] bg-[#DD3910] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        Buka
                    </Link>
                </div>
            </div>
        </article>
    );
}
