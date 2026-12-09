import { GarmentModelStatusBadge } from './PatternProcessingStatusBadge';
import type { GarmentModel, GarmentPattern } from './types';

interface GarmentModelSummaryProps {
    model: GarmentModel;
    patterns: GarmentPattern[];
    isPolling: boolean;
}

export function GarmentModelSummary({
    model,
    patterns,
    isPolling,
}: GarmentModelSummaryProps) {
    const calibratedCount = patterns.filter((p) => p.is_calibrated).length;
    const confirmedCount = patterns.filter(
        (p) => p.is_ready_for_optimization,
    ).length;
    const pendingReviewCount = patterns.filter(
        (p) =>
            p.processing_status === 'needs_review' ||
            p.processing_status === 'needs_manual_drawing',
    ).length;
    const failedCount = patterns.filter(
        (p) => p.processing_status === 'failed',
    ).length;

    const totalAreaCm2 = patterns.reduce((acc, p) => {
        if (p.area_mm2 !== null && p.area_mm2 > 0) {
            return acc + (p.area_mm2 / 100) * p.quantity;
        }
        return acc;
    }, 0);

    return (
        <section
            aria-labelledby="garment-readiness-heading"
            className="rounded-[4px] border border-[#DFDACF] bg-white p-6"
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            Garment Model Review &amp; Readiness
                        </p>
                        {isPolling && (
                            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#DD3910]/30 bg-[#FFF4F0] px-2 py-0.5 text-[10px] font-semibold text-[#DD3910]">
                                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#DD3910]" />
                                Auto-syncing Queue Status
                            </span>
                        )}
                    </div>
                    <h2
                        id="garment-readiness-heading"
                        className="mt-0.5 font-sans text-lg font-bold text-[#252525]"
                    >
                        Status Kesiapan Optimasi Nesting
                    </h2>
                </div>

                <GarmentModelStatusBadge status={model.status} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3.5">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Total Pattern
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {patterns.length}
                    </p>
                    <p className="text-[11px] text-[#6E6B64]">
                        {model.total_piece_quantity} total potongan kain
                    </p>
                </div>

                <div className="rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3.5">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Terkalibrasi Fisik
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {calibratedCount} / {patterns.length}
                    </p>
                    <p className="text-[11px] text-[#6E6B64]">
                        Skala mm/pixel valid
                    </p>
                </div>

                <div className="rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3.5">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Confirmed &amp; Valid
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {confirmedCount} / {patterns.length}
                    </p>
                    <p className="text-[11px] text-[#6E6B64]">
                        Polygon bebas self-intersect
                    </p>
                </div>

                <div className="rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3.5">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Estimasi Total Luas
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {totalAreaCm2 > 0
                            ? `${totalAreaCm2.toFixed(0)} cm²`
                            : '—'}
                    </p>
                    <p className="text-[11px] text-[#6E6B64]">
                        Termasuk pengali quantity
                    </p>
                </div>
            </div>

            {/* Readiness Gate Banner */}
            <div
                className={`mt-4 rounded-[2px] border px-4 py-3 text-xs ${
                    model.is_ready_for_optimization
                        ? 'border-[#2F6B48]/35 bg-[#EDF5F0] text-[#1F5135]'
                        : 'border-[#D7B377] bg-[#FDF6E9] text-[#8A5A0A]'
                }`}
            >
                {model.is_ready_for_optimization ? (
                    <p className="font-semibold">
                        Model berstatus READY — seluruh {patterns.length}{' '}
                        pattern telah memiliki geometri polygon valid, ukuran
                        fisik terkalibrasi, dan telah dikonfirmasi untuk proses
                        optimasi tata letak pemotongan kain.
                    </p>
                ) : patterns.length === 0 ? (
                    <p>
                        Model masih berstatus <strong>DRAFT</strong>. Unggah
                        minimal satu gambar pattern atau salin pattern yang
                        sudah ada untuk memulai.
                    </p>
                ) : (
                    <p>
                        Model masih berstatus <strong>DRAFT</strong> dan dikunci
                        dari proses optimasi hingga seluruh pattern dikonfirmasi
                        ({pendingReviewCount} menunggu review/kalibrasi
                        {failedCount > 0
                            ? `, ${failedCount} gagal deteksi — gunakan Retry atau gambar manual`
                            : ''}
                        ).
                    </p>
                )}
            </div>
        </section>
    );
}
