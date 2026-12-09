import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';
import type { ReusablePatternSummary } from './types';

interface CopyPatternModalProps {
    open: boolean;
    garmentModelId: number;
    reusablePatterns: ReusablePatternSummary[];
    onClose: () => void;
}

export function CopyPatternModal({
    open,
    garmentModelId,
    reusablePatterns,
    onClose,
}: CopyPatternModalProps) {
    const form = useForm<{
        source_pattern_id: number | '';
        quantity: number;
    }>({
        source_pattern_id: reusablePatterns[0]?.id ?? '',
        quantity: 1,
    });

    if (!open) {
        return null;
    }

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (form.data.source_pattern_id === '') {
            return;
        }

        form.post(`/garment-models/${garmentModelId}/patterns/copy`, {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="copy-pattern-modal-title"
        >
            <div className="w-full max-w-xl rounded-[4px] border border-[#DFDACF] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#EFECE3] bg-[#FAF8F2] px-6 py-4">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            Pattern Reuse — Independent Copy
                        </p>
                        <h2
                            id="copy-pattern-modal-title"
                            className="mt-0.5 font-sans text-lg font-bold text-[#252525]"
                        >
                            Salin Pattern dari Koleksi Anda
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup dialog"
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white p-1.5 text-[#6E6B64] hover:border-[#252525]"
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
                    <div className="rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] px-3.5 py-2.5 text-xs text-[#6E6B64]">
                        Menyalin pattern akan membuat{' '}
                        <strong className="text-[#252525]">
                            record pattern baru &amp; salinan file gambar
                            independen
                        </strong>
                        . Perubahan titik polygon atau ukuran pada hasil salinan
                        tidak akan pernah mengubah pattern sumber.
                    </div>

                    {reusablePatterns.length === 0 ? (
                        <p className="py-6 text-center text-sm text-[#6E6B64]">
                            Belum ada pattern tersimpan yang memiliki geometri
                            polygon untuk disalin.
                        </p>
                    ) : (
                        <>
                            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                                {reusablePatterns.map((item) => {
                                    const selected =
                                        form.data.source_pattern_id === item.id;
                                    return (
                                        <label
                                            key={item.id}
                                            className={`flex cursor-pointer items-center gap-3 rounded-[2px] border p-3 transition-colors ${
                                                selected
                                                    ? 'border-[#DD3910] bg-[#FFF4F0]'
                                                    : 'border-[#DFDACF] bg-white hover:bg-[#FAF8F2]'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="source_pattern_id"
                                                checked={selected}
                                                onChange={() =>
                                                    form.setData(
                                                        'source_pattern_id',
                                                        item.id,
                                                    )
                                                }
                                                className="accent-[#DD3910]"
                                            />
                                            <svg
                                                viewBox="0 0 44 44"
                                                fill="none"
                                                className="h-10 w-10 shrink-0 rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-1"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    d={item.preview_svg_path}
                                                    fill="#FFFFFF"
                                                    stroke="#252525"
                                                    strokeWidth={1.6}
                                                />
                                            </svg>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-[#252525]">
                                                    {item.name}
                                                </p>
                                                <p className="truncate text-[11px] text-[#6E6B64]">
                                                    {item.width_mm &&
                                                    item.height_mm
                                                        ? `${item.width_mm.toFixed(1)} × ${item.height_mm.toFixed(1)} mm`
                                                        : 'Belum dikalibrasi'}
                                                    {item.source_model_names
                                                        .length > 0
                                                        ? ` · Model: ${item.source_model_names.join(', ')}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <span
                                                className={`rounded-[2px] px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                                    item.is_confirmed
                                                        ? 'bg-[#EDF5F0] text-[#1F5135]'
                                                        : 'bg-[#EFECE3] text-[#6E6B64]'
                                                }`}
                                            >
                                                {item.is_confirmed
                                                    ? 'Confirmed'
                                                    : item.processing_status}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>

                            <div>
                                <label
                                    htmlFor="copy-pattern-qty"
                                    className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                                >
                                    Quantity Potongan pada Model Ini
                                </label>
                                <input
                                    id="copy-pattern-qty"
                                    type="number"
                                    min={1}
                                    max={500}
                                    required
                                    value={form.data.quantity}
                                    onChange={(e) =>
                                        form.setData(
                                            'quantity',
                                            Math.max(
                                                1,
                                                parseInt(e.target.value, 10) ||
                                                    1,
                                            ),
                                        )
                                    }
                                    className="mt-1.5 w-32 rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                                />
                            </div>
                        </>
                    )}

                    {form.errors.source_pattern_id && (
                        <p className="text-xs font-medium text-[#A82819]">
                            {form.errors.source_pattern_id}
                        </p>
                    )}

                    <div className="flex items-center justify-end gap-3 border-t border-[#EFECE3] pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                        >
                            Batal
                        </button>
                        {reusablePatterns.length > 0 && (
                            <button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    form.data.source_pattern_id === ''
                                }
                                className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B] disabled:opacity-50"
                            >
                                {form.processing
                                    ? 'Menyalin...'
                                    : 'Salin ke Garment Model Ini'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
