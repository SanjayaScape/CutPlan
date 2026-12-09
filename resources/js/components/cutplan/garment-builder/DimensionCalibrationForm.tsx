import { router } from '@inertiajs/react';
import { useMemo, useState, type FormEvent } from 'react';
import { calculatePixelBounds, calculatePolygonArea } from './polygonGeometry';
import type { GarmentPattern, PatternGeometry } from './types';

interface DimensionCalibrationFormProps {
    pattern: GarmentPattern;
    workingPoints: PatternGeometry;
    hasUnsavedPolygonChanges: boolean;
    polygonIsValid: boolean;
}

export function DimensionCalibrationForm({
    pattern,
    workingPoints,
    hasUnsavedPolygonChanges,
    polygonIsValid,
}: DimensionCalibrationFormProps) {
    const [axis, setAxis] = useState<'width' | 'height'>('height');
    const [unit, setUnit] = useState<'cm' | 'mm'>('cm');
    const [knownValueInput, setKnownValueInput] = useState<string>(() => {
        if (pattern.height_mm !== null && pattern.height_mm > 0) {
            return (pattern.height_mm / 10).toFixed(1);
        }
        return '';
    });
    const [submitting, setSubmitting] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);

    const pixelBounds = useMemo(
        () =>
            workingPoints.length >= 3
                ? calculatePixelBounds(workingPoints)
                : null,
        [workingPoints],
    );
    const pixelArea = useMemo(
        () =>
            workingPoints.length >= 3 ? calculatePolygonArea(workingPoints) : 0,
        [workingPoints],
    );

    const livePreview = useMemo(() => {
        if (!pixelBounds || pixelBounds.width <= 0 || pixelBounds.height <= 0) {
            return null;
        }
        const parsed = parseFloat(knownValueInput);
        if (!Number.isFinite(parsed) || parsed <= 0) {
            return null;
        }

        const knownMm = unit === 'cm' ? parsed * 10 : parsed;
        const refPx = axis === 'width' ? pixelBounds.width : pixelBounds.height;
        if (refPx <= 0) {
            return null;
        }

        const scaleFactor = knownMm / refPx;
        const widthMm = pixelBounds.width * scaleFactor;
        const heightMm = pixelBounds.height * scaleFactor;
        const areaMm2 = pixelArea * scaleFactor * scaleFactor;

        return {
            scaleFactor,
            widthMm,
            heightMm,
            areaMm2,
            widthCm: widthMm / 10,
            heightCm: heightMm / 10,
            areaCm2: areaMm2 / 100,
        };
    }, [axis, knownValueInput, pixelArea, pixelBounds, unit]);

    const aspectWarning = useMemo(() => {
        if (!pixelBounds || pixelBounds.width <= 0 || pixelBounds.height <= 0) {
            return false;
        }
        const ratio =
            Math.max(pixelBounds.width, pixelBounds.height) /
            Math.min(pixelBounds.width, pixelBounds.height);
        return (
            Boolean(pattern.latest_detection_job?.perspective_warning) ||
            ratio > 7.5
        );
    }, [pattern.latest_detection_job?.perspective_warning, pixelBounds]);

    const handleCalibrate = (event: FormEvent) => {
        event.preventDefault();
        setLocalError(null);

        const parsed = parseFloat(knownValueInput);
        if (!Number.isFinite(parsed) || parsed <= 0) {
            setLocalError('Masukkan ukuran fisik positif (> 0).');
            return;
        }

        if (!polygonIsValid) {
            setLocalError(
                'Perbaiki dan simpan geometri polygon yang valid terlebih dahulu.',
            );
            return;
        }

        if (hasUnsavedPolygonChanges) {
            setLocalError(
                'Simpan perubahan polygon terlebih dahulu sebelum mengkalibrasi ukuran fisik.',
            );
            return;
        }

        setSubmitting(true);
        router.post(
            `/garment-patterns/${pattern.id}/calibrate`,
            {
                axis,
                known_value: parsed,
                unit,
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <section
            aria-labelledby="calibration-panel-heading"
            className="rounded-[4px] border border-[#DFDACF] bg-white p-5"
        >
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                Step 2 &middot; Manual Dimension Calibration
            </p>
            <h2
                id="calibration-panel-heading"
                className="mt-0.5 font-sans text-base font-bold text-[#252525]"
            >
                Kalibrasi Ukuran Fisik Pattern
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6E6B64]">
                Koordinat polygon disimpan dalam pixel gambar asli. Masukkan
                salah satu ukuran fisik nyata yang diketahui untuk menghitung{' '}
                <code>scale_factor</code> (mm/px).
            </p>

            {/* Pixel Bounding Box Summary */}
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-3 text-xs">
                <div>
                    <span className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Pixel Bounding Box
                    </span>
                    <p className="mt-0.5 font-bold text-[#252525]">
                        {pixelBounds
                            ? `${pixelBounds.width.toFixed(1)} × ${pixelBounds.height.toFixed(1)} px`
                            : 'Belum ada polygon'}
                    </p>
                </div>
                <div>
                    <span className="text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                        Current Scale
                    </span>
                    <p className="mt-0.5 font-bold text-[#252525]">
                        {pattern.scale_factor
                            ? `${pattern.scale_factor.toFixed(4)} mm/px`
                            : 'Belum dikalibrasi'}
                    </p>
                </div>
            </div>

            {aspectWarning && (
                <div
                    role="alert"
                    className="mt-3 rounded-[2px] border border-[#D7B377] bg-[#FDF6E9] px-3 py-2 text-[11px] leading-relaxed text-[#8A5A0A]"
                >
                    <strong>Peringatan Perspektif / Rasio:</strong> Proporsi
                    bounding box sangat ekstrem atau menyentuh tepi bingkai
                    foto. Pastikan kamera tegak lurus (orthographic) terhadap
                    pattern agar kalibrasi satu sumbu akurat.
                </div>
            )}

            <form onSubmit={handleCalibrate} className="mt-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                    <div>
                        <label
                            htmlFor="cal-axis"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Dimensi Acuan
                        </label>
                        <select
                            id="cal-axis"
                            value={axis}
                            onChange={(e) =>
                                setAxis(
                                    e.target.value === 'width'
                                        ? 'width'
                                        : 'height',
                                )
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        >
                            <option value="height">Tinggi (Height)</option>
                            <option value="width">Lebar (Width)</option>
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="cal-unit"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Satuan Input
                        </label>
                        <select
                            id="cal-unit"
                            value={unit}
                            onChange={(e) =>
                                setUnit(e.target.value === 'mm' ? 'mm' : 'cm')
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        >
                            <option value="cm">Centimeter (cm)</option>
                            <option value="mm">Millimeter (mm)</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="cal-known-value"
                        className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Ukuran Fisik Sebenarnya ({unit})
                    </label>
                    <input
                        id="cal-known-value"
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={knownValueInput}
                        onChange={(e) => setKnownValueInput(e.target.value)}
                        placeholder={
                            unit === 'cm' ? 'Contoh: 72.5' : 'Contoh: 725'
                        }
                        className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-sm font-semibold text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    />
                </div>

                {/* Live Derived Preview */}
                {livePreview && (
                    <div className="rounded-[2px] border border-[#2F6B48]/25 bg-[#EDF5F0] p-3 text-xs text-[#1F5135]">
                        <p className="text-[10px] font-bold tracking-wider uppercase">
                            Preview Hasil Kalibrasi (Rasio Dipertahankan)
                        </p>
                        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            <span>
                                Lebar:{' '}
                                <strong>
                                    {livePreview.widthMm.toFixed(1)} mm
                                </strong>{' '}
                                ({livePreview.widthCm.toFixed(2)} cm)
                            </span>
                            <span>
                                Tinggi:{' '}
                                <strong>
                                    {livePreview.heightMm.toFixed(1)} mm
                                </strong>{' '}
                                ({livePreview.heightCm.toFixed(2)} cm)
                            </span>
                            <span>
                                Luas:{' '}
                                <strong>
                                    {livePreview.areaCm2.toFixed(1)} cm²
                                </strong>
                            </span>
                            <span>
                                Scale:{' '}
                                <strong>
                                    {livePreview.scaleFactor.toFixed(4)} mm/px
                                </strong>
                            </span>
                        </div>
                    </div>
                )}

                {localError && (
                    <p className="text-xs font-medium text-[#A82819]">
                        {localError}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={submitting || !pixelBounds}
                    className="w-full cursor-pointer rounded-[2px] border border-[#252525] bg-[#252525] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#111111] disabled:opacity-50"
                >
                    {submitting
                        ? 'Menghitung & Menyimpan Skala...'
                        : 'Terapkan Kalibrasi Dimensi'}
                </button>
            </form>
        </section>
    );
}
