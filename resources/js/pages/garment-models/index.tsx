import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { GarmentBuilderLayout } from '@/components/cutplan/garment-builder/GarmentBuilderLayout';
import { GarmentModelCard } from '@/components/cutplan/garment-builder/GarmentModelCard';
import {
    DeleteGarmentModelModal,
    GarmentModelFormModal,
} from '@/components/cutplan/garment-builder/GarmentModelFormModal';
import type { GarmentModel } from '@/components/cutplan/garment-builder/types';

interface GarmentModelsIndexProps {
    models: GarmentModel[];
    stats: {
        total_models: number;
        ready_models: number;
        draft_models: number;
        total_patterns: number;
    };
    filters: {
        search: string;
        status: 'all' | 'draft' | 'ready';
    };
}

export default function GarmentModelsIndexPage({
    models,
    stats,
    filters,
}: GarmentModelsIndexProps) {
    const [searchQuery, setSearchQuery] = useState(filters.search ?? '');
    const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'ready'>(
        filters.status ?? 'all',
    );
    const [modalOpen, setModalOpen] = useState(false);
    const [editingModel, setEditingModel] = useState<GarmentModel | null>(null);
    const [deletingModel, setDeletingModel] = useState<GarmentModel | null>(
        null,
    );
    const [deletingBusy, setDeletingBusy] = useState(false);

    const filteredModels = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return models.filter((m) => {
            if (statusFilter !== 'all' && m.status !== statusFilter) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                m.name.toLowerCase().includes(q) ||
                (m.description ?? '').toLowerCase().includes(q) ||
                (m.category ?? '').toLowerCase().includes(q)
            );
        });
    }, [models, searchQuery, statusFilter]);

    const handleOpenCreate = () => {
        setEditingModel(null);
        setModalOpen(true);
    };

    const handleOpenEdit = (target: GarmentModel) => {
        setEditingModel(target);
        setModalOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!deletingModel) {
            return;
        }
        setDeletingBusy(true);
        router.delete(`/garment-models/${deletingModel.id}`, {
            onFinish: () => {
                setDeletingBusy(false);
                setDeletingModel(null);
            },
        });
    };

    return (
        <GarmentBuilderLayout>
            <Head title="Garment Model Builder — CutPlan" />

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                        Garment Engineering &amp; Pattern Pipeline
                    </p>
                    <h1 className="mt-1 font-sans text-3xl font-bold tracking-tight text-[#252525]">
                        Garment Model Builder
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-sm text-[#6E6B64]">
                        Bangun model pakaian utuh dari beberapa gambar pattern
                        individual, deteksi kontur otomatis dengan OpenCV,
                        koreksi polygon secara presisi, dan kalibrasi dimensi
                        fisik sebelum optimasi tata letak kain.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-xs font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#B82D0B]"
                >
                    <span>+ Buat Garment Model</span>
                </button>
            </div>

            {/* Summary KPI Strip */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[4px] border border-[#DFDACF] bg-white p-4">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Total Garment Models
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {stats.total_models}
                    </p>
                </div>
                <div className="rounded-[4px] border border-[#DFDACF] bg-white p-4">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Ready for Nesting
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#1F5135]">
                        {stats.ready_models}
                    </p>
                </div>
                <div className="rounded-[4px] border border-[#DFDACF] bg-white p-4">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Draft Models
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {stats.draft_models}
                    </p>
                </div>
                <div className="rounded-[4px] border border-[#DFDACF] bg-white p-4">
                    <p className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Total Pattern Pieces
                    </p>
                    <p className="mt-1 font-sans text-2xl font-bold text-[#252525]">
                        {stats.total_patterns}
                    </p>
                </div>
            </div>

            {/* Search & Status Filter Bar */}
            <div className="mt-7 flex flex-col gap-3 rounded-[4px] border border-[#DFDACF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama garment model, kategori, atau deskripsi..."
                        aria-label="Cari garment model"
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2 text-sm text-[#252525] placeholder:text-[#6E6B64]/70 focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    />
                </div>

                <div
                    role="tablist"
                    aria-label="Filter status garment model"
                    className="inline-flex rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] p-1"
                >
                    {(
                        [
                            { id: 'all', label: 'All Models' },
                            { id: 'ready', label: 'Ready' },
                            { id: 'draft', label: 'Draft' },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={statusFilter === tab.id}
                            onClick={() => setStatusFilter(tab.id)}
                            className={`cursor-pointer rounded-[2px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                statusFilter === tab.id
                                    ? 'bg-[#252525] text-white'
                                    : 'text-[#6E6B64] hover:text-[#252525]'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Models Grid or Empty State */}
            {stats.total_models === 0 ? (
                <div className="mt-8 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#DFDACF] bg-white px-6 py-16 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] text-[#DD3910]">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            className="h-7 w-7"
                            aria-hidden="true"
                        >
                            <path
                                d="M7.5 4L12 6.5L16.5 4L21 8L18.5 11.5L16.5 10.2V20H7.5V10.2L5.5 11.5L3 8L7.5 4Z"
                                stroke="currentColor"
                                strokeWidth="1.6"
                            />
                        </svg>
                    </div>
                    <h2 className="mt-4 font-sans text-xl font-bold text-[#252525]">
                        Belum Ada Garment Model
                    </h2>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#6E6B64]">
                        Buat garment model pertama Anda (misalnya Kemeja Oxford
                        yang terdiri dari Front Body, Back Body, Sleeve, dan
                        Collar), unggah foto setiap pattern, dan biarkan OpenCV
                        mendeteksi konturnya secara otomatis.
                    </p>
                    <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="mt-5 cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        + Buat Garment Model Pertama
                    </button>
                </div>
            ) : filteredModels.length === 0 ? (
                <div className="mt-8 rounded-[4px] border border-[#DFDACF] bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-[#252525]">
                        Tidak ada garment model yang cocok dengan filter
                        pencarian.
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                        }}
                        className="mt-3 cursor-pointer text-xs font-semibold text-[#DD3910] hover:underline"
                    >
                        Reset pencarian &amp; filter
                    </button>
                </div>
            ) : (
                <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {filteredModels.map((item) => (
                        <GarmentModelCard
                            key={item.id}
                            model={item}
                            onEdit={handleOpenEdit}
                            onDelete={setDeletingModel}
                        />
                    ))}
                </div>
            )}

            <GarmentModelFormModal
                open={modalOpen}
                editingModel={editingModel}
                onClose={() => setModalOpen(false)}
            />

            <DeleteGarmentModelModal
                model={deletingModel}
                processing={deletingBusy}
                onConfirm={handleConfirmDelete}
                onClose={() => setDeletingModel(null)}
            />
        </GarmentBuilderLayout>
    );
}
