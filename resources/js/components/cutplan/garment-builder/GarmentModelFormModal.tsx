import { useForm } from '@inertiajs/react';
import { useEffect, type FormEvent } from 'react';
import type { GarmentModel } from './types';

interface GarmentModelFormModalProps {
    open: boolean;
    editingModel: GarmentModel | null;
    onClose: () => void;
}

const CATEGORY_OPTIONS = [
    { value: '', label: 'Pilih kategori (opsional)' },
    { value: 'shirts', label: 'Shirts / Kemeja' },
    { value: 'trousers', label: 'Trousers / Celana' },
    { value: 'hoodies', label: 'Hoodies & Sweatshirts' },
    { value: 'jackets', label: 'Jackets & Outerwear' },
    { value: 'dresses', label: 'Dresses & Skirts' },
    { value: 'custom', label: 'Custom Apparel' },
];

export function GarmentModelFormModal({
    open,
    editingModel,
    onClose,
}: GarmentModelFormModalProps) {
    const form = useForm({
        name: editingModel?.name ?? '',
        description: editingModel?.description ?? '',
        category: editingModel?.category ?? '',
    });

    useEffect(() => {
        if (open) {
            form.setData({
                name: editingModel?.name ?? '',
                description: editingModel?.description ?? '',
                category: editingModel?.category ?? '',
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingModel]);

    if (!open) {
        return null;
    }

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();

        if (editingModel) {
            form.patch(`/garment-models/${editingModel.id}`, {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
            return;
        }

        form.post('/garment-models', {
            onSuccess: () => onClose(),
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="garment-model-modal-title"
        >
            <div className="w-full max-w-lg rounded-[4px] border border-[#DFDACF] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#EFECE3] bg-[#FAF8F2] px-6 py-4">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            {editingModel ? 'Edit Model' : 'New Garment Model'}
                        </p>
                        <h2
                            id="garment-model-modal-title"
                            className="mt-0.5 font-sans text-lg font-bold text-[#252525]"
                        >
                            {editingModel
                                ? 'Perbarui Informasi Garment Model'
                                : 'Buat Garment Model Baru'}
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup dialog"
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white p-1.5 text-[#6E6B64] hover:border-[#252525] hover:text-[#252525]"
                    >
                        <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path
                                d="M4 4L12 12M12 4L4 12"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="square"
                            />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 p-6">
                    <div>
                        <label
                            htmlFor="gm-name"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Model Name <span className="text-[#DD3910]">*</span>
                        </label>
                        <input
                            id="gm-name"
                            type="text"
                            required
                            maxLength={150}
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Contoh: Relaxed Oxford Shirt — Size M"
                            className="mt-1.5 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] placeholder:text-[#6E6B64]/60 focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        />
                        {form.errors.name && (
                            <p className="mt-1 text-xs font-medium text-[#DD3910]">
                                {form.errors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="gm-category"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Category{' '}
                            <span className="font-normal text-[#6E6B64]">
                                (Opsional)
                            </span>
                        </label>
                        <select
                            id="gm-category"
                            value={form.data.category}
                            onChange={(e) =>
                                form.setData('category', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        >
                            {CATEGORY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        {form.errors.category && (
                            <p className="mt-1 text-xs font-medium text-[#DD3910]">
                                {form.errors.category}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="gm-description"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Description{' '}
                            <span className="font-normal text-[#6E6B64]">
                                (Opsional)
                            </span>
                        </label>
                        <textarea
                            id="gm-description"
                            rows={3}
                            maxLength={1000}
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                            placeholder="Catatan konstruksi pakaian, komponen Front Body, Back Body, Sleeve, Collar..."
                            className="mt-1.5 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] placeholder:text-[#6E6B64]/60 focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        />
                        {form.errors.description && (
                            <p className="mt-1 text-xs font-medium text-[#DD3910]">
                                {form.errors.description}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-[#EFECE3] pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={form.processing}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:opacity-60"
                        >
                            {form.processing
                                ? 'Menyimpan...'
                                : editingModel
                                  ? 'Simpan Perubahan'
                                  : 'Buat & Lanjut Upload Pattern'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

interface DeleteGarmentModelModalProps {
    model: GarmentModel | null;
    processing: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export function DeleteGarmentModelModal({
    model,
    processing,
    onConfirm,
    onClose,
}: DeleteGarmentModelModalProps) {
    if (!model) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-garment-model-title"
        >
            <div className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-white p-6 shadow-xl">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#A82819] uppercase">
                    Konfirmasi Penghapusan
                </p>
                <h2
                    id="delete-garment-model-title"
                    className="mt-1 font-sans text-lg font-bold text-[#252525]"
                >
                    Hapus &ldquo;{model.name}&rdquo;?
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6E6B64]">
                    Garment model ini memiliki{' '}
                    <strong className="text-[#252525]">
                        {model.pattern_count} pattern
                    </strong>
                    . Menghapus garment model akan mengarsipkan model ini dari
                    daftar aktif tanpa merusak riwayat layout yang sudah
                    tersimpan.
                </p>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className="cursor-pointer rounded-[2px] bg-[#A82819] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E2013] disabled:opacity-60"
                    >
                        {processing ? 'Menghapus...' : 'Ya, Hapus Model'}
                    </button>
                </div>
            </div>
        </div>
    );
}
