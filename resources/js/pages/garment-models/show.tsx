import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { CopyPatternModal } from '@/components/cutplan/garment-builder/CopyPatternModal';
import { GarmentBuilderLayout } from '@/components/cutplan/garment-builder/GarmentBuilderLayout';
import {
    DeleteGarmentModelModal,
    GarmentModelFormModal,
} from '@/components/cutplan/garment-builder/GarmentModelFormModal';
import { GarmentModelSummary } from '@/components/cutplan/garment-builder/GarmentModelSummary';
import { PatternCollectionCard } from '@/components/cutplan/garment-builder/PatternCollectionCard';
import { GarmentModelStatusBadge } from '@/components/cutplan/garment-builder/PatternProcessingStatusBadge';
import { PatternUploadZone } from '@/components/cutplan/garment-builder/PatternUploadZone';
import type {
    GarmentModel,
    GarmentPattern,
    ReusablePatternSummary,
    UploadLimits,
} from '@/components/cutplan/garment-builder/types';

interface GarmentModelShowProps {
    model: GarmentModel;
    patterns: GarmentPattern[];
    hasActiveJobs: boolean;
    reusablePatterns: ReusablePatternSummary[];
    uploadLimits: UploadLimits;
}

interface PollingPayload {
    model: GarmentModel;
    patterns: GarmentPattern[];
    has_active_jobs: boolean;
}

export default function GarmentModelShowPage({
    model,
    patterns,
    hasActiveJobs,
    reusablePatterns,
    uploadLimits,
}: GarmentModelShowProps) {
    const [liveModel, setLiveModel] = useState<GarmentModel>(model);
    const [livePatterns, setLivePatterns] =
        useState<GarmentPattern[]>(patterns);
    const [liveHasActiveJobs, setLiveHasActiveJobs] =
        useState<boolean>(hasActiveJobs);

    const [editModalOpen, setEditModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [copyModalOpen, setCopyModalOpen] = useState(false);

    useEffect(() => {
        setLiveModel(model);
        setLivePatterns(patterns);
        setLiveHasActiveJobs(hasActiveJobs);
    }, [model, patterns, hasActiveJobs]);

    // Lightweight 2.5s background polling ONLY while at least one pattern is queued or processing
    useEffect(() => {
        if (!liveHasActiveJobs) {
            return;
        }

        let cancelled = false;
        const interval = window.setInterval(async () => {
            try {
                const response = await fetch(
                    `/garment-models/${liveModel.id}/patterns/status`,
                    {
                        method: 'GET',
                        credentials: 'same-origin',
                        headers: {
                            Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                    },
                );
                if (!response.ok || cancelled) {
                    return;
                }
                const payload = (await response.json()) as PollingPayload;
                if (!cancelled) {
                    setLiveModel(payload.model);
                    setLivePatterns(payload.patterns);
                    setLiveHasActiveJobs(payload.has_active_jobs);
                }
            } catch {
                // Ignore transient polling network blips
            }
        }, 2500);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
        };
    }, [liveHasActiveJobs, liveModel.id]);

    const handleConfirmDeleteModel = () => {
        setDeleteBusy(true);
        router.delete(`/garment-models/${liveModel.id}`, {
            onFinish: () => {
                setDeleteBusy(false);
                setDeleteModalOpen(false);
            },
        });
    };

    return (
        <GarmentBuilderLayout>
            <Head title={`${liveModel.name} — Garment Model Builder`} />

            {/* Breadcrumb & Model Header */}
            <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#6E6B64]">
                    <Link
                        href="/garment-models"
                        className="hover:text-[#DD3910]"
                    >
                        Garment Models
                    </Link>
                    <span>/</span>
                    <span className="font-semibold text-[#252525]">
                        {liveModel.name}
                    </span>
                </div>

                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="font-sans text-3xl font-bold tracking-tight text-[#252525]">
                                {liveModel.name}
                            </h1>
                            <GarmentModelStatusBadge
                                status={liveModel.status}
                            />
                        </div>
                        {liveModel.description && (
                            <p className="mt-1.5 max-w-2xl text-sm text-[#6E6B64]">
                                {liveModel.description}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCopyModalOpen(true)}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                        >
                            + Salin Pattern Existing
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditModalOpen(true)}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                        >
                            Edit Info Model
                        </button>
                        <button
                            type="button"
                            onClick={() => setDeleteModalOpen(true)}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#A82819] transition-colors hover:border-[#A82819] hover:bg-[#FDF0EE]"
                        >
                            Hapus Model
                        </button>
                    </div>
                </div>
            </div>

            {/* Readiness Summary */}
            <div className="mt-6">
                <GarmentModelSummary
                    model={liveModel}
                    patterns={livePatterns}
                    isPolling={liveHasActiveJobs}
                />
            </div>

            {/* Multiple Pattern Image Upload */}
            <div className="mt-6">
                <PatternUploadZone
                    garmentModelId={liveModel.id}
                    uploadLimits={uploadLimits}
                    onUploadCompleted={() => setLiveHasActiveJobs(true)}
                />
            </div>

            {/* Garment Model Pattern Collection */}
            <section
                aria-labelledby="pattern-collection-heading"
                className="mt-8"
            >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            Garment Model Pattern Collection
                        </p>
                        <h2
                            id="pattern-collection-heading"
                            className="mt-0.5 font-sans text-xl font-bold text-[#252525]"
                        >
                            Koleksi Pattern ({livePatterns.length} Komponen)
                        </h2>
                    </div>

                    {livePatterns.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setCopyModalOpen(true)}
                            className="cursor-pointer text-xs font-semibold text-[#DD3910] hover:underline"
                        >
                            + Reuse / Salin Pattern dari Koleksi
                        </button>
                    )}
                </div>

                {livePatterns.length === 0 ? (
                    <div className="mt-4 rounded-[4px] border border-dashed border-[#DFDACF] bg-white px-6 py-12 text-center">
                        <p className="text-sm font-semibold text-[#252525]">
                            Belum ada komponen pattern di dalam model pakaian
                            ini.
                        </p>
                        <p className="mt-1 text-xs text-[#6E6B64]">
                            Unggah satu atau beberapa foto pattern di atas
                            (misalnya Front Body, Back Body, Sleeve, Collar)
                            untuk memulai deteksi kontur OpenCV.
                        </p>
                    </div>
                ) : (
                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {livePatterns.map((item) => (
                            <PatternCollectionCard
                                key={item.id}
                                garmentModelId={liveModel.id}
                                pattern={item}
                            />
                        ))}
                    </div>
                )}
            </section>

            <GarmentModelFormModal
                open={editModalOpen}
                editingModel={liveModel}
                onClose={() => setEditModalOpen(false)}
            />

            <DeleteGarmentModelModal
                model={deleteModalOpen ? liveModel : null}
                processing={deleteBusy}
                onConfirm={handleConfirmDeleteModel}
                onClose={() => setDeleteModalOpen(false)}
            />

            <CopyPatternModal
                open={copyModalOpen}
                garmentModelId={liveModel.id}
                reusablePatterns={reusablePatterns}
                onClose={() => setCopyModalOpen(false)}
            />
        </GarmentBuilderLayout>
    );
}
