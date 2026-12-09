import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { PatternProcessingStatusBadge } from './PatternProcessingStatusBadge';
import type { GarmentPattern, RotationRules } from './types';

interface PatternCollectionCardProps {
    garmentModelId: number;
    pattern: GarmentPattern;
}

function formatRotationLabel(rules: RotationRules): string {
    switch (rules.mode) {
        case 'locked':
            return `Locked ${rules.min_deg}°`;
        case 'step':
            return `Step ${rules.step_deg ?? 180}°`;
        case 'range':
            return `Range ${rules.min_deg}°–${rules.max_deg}°`;
        default:
            return 'Bebas 0°–360°';
    }
}

export function PatternCollectionCard({
    garmentModelId,
    pattern,
}: PatternCollectionCardProps) {
    const [busyAction, setBusyAction] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleRetryDetection = () => {
        setBusyAction('retry');
        router.post(
            `/garment-patterns/${pattern.id}/retry`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyAction(null),
            },
        );
    };

    const handleRemovePattern = () => {
        setBusyAction('delete');
        router.delete(
            `/garment-models/${garmentModelId}/patterns/${pattern.id}`,
            {
                preserveScroll: true,
                onFinish: () => {
                    setBusyAction(null);
                    setConfirmDelete(false);
                },
            },
        );
    };

    const handleQuickQuantityChange = (delta: number) => {
        const nextQty = pattern.quantity + delta;
        if (nextQty < 1 || nextQty > 500 || busyAction !== null) {
            return;
        }
        setBusyAction('qty');
        router.patch(
            `/garment-models/${garmentModelId}/patterns/${pattern.id}/config`,
            {
                name: pattern.name,
                quantity: nextQty,
                rotation_rules: pattern.rotation_rules,
                grain_direction: pattern.grain_direction,
            },
            {
                preserveScroll: true,
                onFinish: () => setBusyAction(null),
            },
        );
    };

    const hasDimensions =
        pattern.width_mm !== null &&
        pattern.height_mm !== null &&
        pattern.area_mm2 !== null;

    return (
        <article className="flex flex-col justify-between overflow-hidden rounded-[4px] border border-[#DFDACF] bg-white transition-colors hover:border-[#DD3910]">
            <div>
                {/* Pattern Thumbnail + Polygon Overlay */}
                <div className="relative flex h-44 items-center justify-center overflow-hidden border-b border-[#EFECE3] bg-[#FAF8F2] p-3">
                    <div
                        className="pointer-events-none absolute inset-0 opacity-40"
                        aria-hidden="true"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, #E7E2D6 1px, transparent 1px), linear-gradient(to bottom, #E7E2D6 1px, transparent 1px)',
                            backgroundSize: '18px 18px',
                        }}
                    />

                    <div className="absolute top-3 left-3 z-10">
                        <PatternProcessingStatusBadge
                            status={pattern.processing_status}
                            isConfirmed={pattern.is_confirmed}
                        />
                    </div>

                    <div className="absolute top-3 right-3 z-10">
                        <span className="inline-flex items-center rounded-[2px] border border-[#DFDACF] bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#252525]">
                            &times;{pattern.quantity} pcs
                        </span>
                    </div>

                    {pattern.image_url &&
                    pattern.image_width &&
                    pattern.image_height ? (
                        <svg
                            viewBox={`0 0 ${pattern.image_width} ${pattern.image_height}`}
                            className="relative z-0 max-h-36 max-w-full rounded-[2px] border border-[#DFDACF] bg-white shadow-xs"
                        >
                            <image
                                href={pattern.image_url}
                                x={0}
                                y={0}
                                width={pattern.image_width}
                                height={pattern.image_height}
                                preserveAspectRatio="none"
                            />
                            {pattern.polygon_data &&
                                pattern.polygon_data.length >= 3 && (
                                    <polygon
                                        points={pattern.polygon_data
                                            .map((p) => `${p.x},${p.y}`)
                                            .join(' ')}
                                        fill="rgba(221, 57, 16, 0.2)"
                                        stroke="#DD3910"
                                        strokeWidth={Math.max(
                                            2,
                                            Math.max(
                                                pattern.image_width,
                                                pattern.image_height,
                                            ) * 0.006,
                                        )}
                                    />
                                )}
                        </svg>
                    ) : (
                        <svg
                            viewBox="0 0 44 44"
                            fill="none"
                            className="relative z-0 h-20 w-20"
                            aria-hidden="true"
                        >
                            <path
                                d={pattern.preview_svg_path}
                                fill="#FFFFFF"
                                stroke="#252525"
                                strokeWidth={1.6}
                                strokeLinejoin="round"
                            />
                        </svg>
                    )}
                </div>

                {/* Metadata */}
                <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="font-sans text-base font-bold text-[#252525]">
                            {pattern.name}
                        </h3>
                        <span
                            className={`shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                                pattern.is_confirmed
                                    ? 'bg-[#EDF5F0] text-[#1F5135]'
                                    : 'bg-[#EFECE3] text-[#6E6B64]'
                            }`}
                        >
                            {pattern.is_confirmed ? 'Confirmed' : 'Unconfirmed'}
                        </span>
                    </div>

                    {/* Physical & Pixel Dimensions */}
                    <dl className="mt-3 grid grid-cols-2 gap-2 rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-2.5 text-xs">
                        <div>
                            <dt className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                                Dimensi Fisik
                            </dt>
                            <dd className="mt-0.5 font-semibold text-[#252525]">
                                {hasDimensions
                                    ? `${pattern.width_mm?.toFixed(1)} × ${pattern.height_mm?.toFixed(1)} mm`
                                    : 'Belum dikalibrasi'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                                Luas Area
                            </dt>
                            <dd className="mt-0.5 font-semibold text-[#252525]">
                                {hasDimensions && pattern.area_mm2 !== null
                                    ? `${(pattern.area_mm2 / 100).toFixed(1)} cm²`
                                    : pattern.pixel_area
                                      ? `${Math.round(pattern.pixel_area)} px²`
                                      : '—'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                                Rotasi
                            </dt>
                            <dd className="mt-0.5 font-medium text-[#252525]">
                                {formatRotationLabel(pattern.rotation_rules)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                                Grain Direction
                            </dt>
                            <dd className="mt-0.5 font-medium text-[#252525] capitalize">
                                {pattern.grain_direction
                                    ? pattern.grain_direction.replace(
                                          'angle:',
                                          'Sudut ',
                                      )
                                    : 'Opsional (Bebas)'}
                            </dd>
                        </div>
                    </dl>

                    {pattern.latest_detection_job?.error_message && (
                        <p className="mt-2.5 rounded-[2px] border border-[#C93B2B]/35 bg-[#FDF0EE] px-2.5 py-1.5 text-[11px] text-[#A82819]">
                            {pattern.latest_detection_job.error_message}
                        </p>
                    )}

                    {pattern.latest_detection_job?.ambiguous_candidates &&
                        !pattern.is_confirmed && (
                            <p className="mt-2.5 rounded-[2px] border border-[#D7B377] bg-[#FDF6E9] px-2.5 py-1.5 text-[11px] text-[#8A5A0A]">
                                Terdeteksi beberapa kandidat kontur; mohon
                                periksa titik polygon di editor.
                            </p>
                        )}
                </div>
            </div>

            {/* Footer Controls */}
            <div className="border-t border-[#EFECE3] bg-[#FAF8F2]/60 px-4 py-3">
                {confirmDelete ? (
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#A82819]">
                            Hapus pattern ini?
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(false)}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-xs font-medium text-[#252525]"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={busyAction === 'delete'}
                                onClick={handleRemovePattern}
                                className="cursor-pointer rounded-[2px] bg-[#A82819] px-2.5 py-1 text-xs font-semibold text-white"
                            >
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {/* Quick Quantity Stepper */}
                        <div className="inline-flex items-center rounded-[2px] border border-[#DFDACF] bg-white">
                            <button
                                type="button"
                                disabled={
                                    pattern.quantity <= 1 || busyAction !== null
                                }
                                onClick={() => handleQuickQuantityChange(-1)}
                                aria-label="Kurangi quantity"
                                className="cursor-pointer px-2 py-1 text-xs font-bold text-[#252525] hover:bg-[#FAF8F2] disabled:opacity-40"
                            >
                                &minus;
                            </button>
                            <span className="border-x border-[#DFDACF] px-2.5 py-1 text-xs font-semibold text-[#252525]">
                                Qty {pattern.quantity}
                            </span>
                            <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handleQuickQuantityChange(1)}
                                aria-label="Tambah quantity"
                                className="cursor-pointer px-2 py-1 text-xs font-bold text-[#252525] hover:bg-[#FAF8F2] disabled:opacity-40"
                            >
                                +
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                            {(pattern.processing_status === 'failed' ||
                                pattern.processing_status ===
                                    'needs_manual_drawing') &&
                                pattern.has_image && (
                                    <button
                                        type="button"
                                        disabled={busyAction !== null}
                                        onClick={handleRetryDetection}
                                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-xs font-semibold text-[#252525] hover:border-[#DD3910]"
                                    >
                                        {busyAction === 'retry'
                                            ? 'Retry...'
                                            : 'Retry OpenCV'}
                                    </button>
                                )}

                            <button
                                type="button"
                                onClick={() => setConfirmDelete(true)}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2 py-1 text-xs font-medium text-[#A82819] hover:border-[#A82819]"
                            >
                                Hapus
                            </button>

                            <Link
                                href={`/garment-models/${garmentModelId}/patterns/${pattern.id}/edit`}
                                className="inline-flex items-center rounded-[2px] bg-[#DD3910] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                            >
                                {pattern.is_confirmed
                                    ? 'Edit Workspace'
                                    : 'Koreksi & Kalibrasi'}
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}
