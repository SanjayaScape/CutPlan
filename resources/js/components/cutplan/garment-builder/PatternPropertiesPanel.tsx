import { router } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
    GarmentPattern,
    RotationConstraintMode,
    RotationRules,
} from './types';

interface PatternPropertiesPanelProps {
    garmentModelId: number;
    pattern: GarmentPattern;
    hasUnsavedPolygonChanges: boolean;
    polygonIsValid: boolean;
}

export function PatternPropertiesPanel({
    garmentModelId,
    pattern,
    hasUnsavedPolygonChanges,
    polygonIsValid,
}: PatternPropertiesPanelProps) {
    const [name, setName] = useState(pattern.name);
    const [quantity, setQuantity] = useState(pattern.quantity);
    const [rotationMode, setRotationMode] = useState<RotationConstraintMode>(
        pattern.rotation_rules.mode,
    );
    const [stepDeg, setStepDeg] = useState<number>(
        pattern.rotation_rules.step_deg ?? 180,
    );
    const [minDeg, setMinDeg] = useState<number>(
        pattern.rotation_rules.min_deg ?? 0,
    );
    const [maxDeg, setMaxDeg] = useState<number>(
        pattern.rotation_rules.max_deg ?? 360,
    );

    const initialGrain = pattern.grain_direction ?? '';
    const isCustomAngleInitial = initialGrain.startsWith('angle:');
    const [grainPreset, setGrainPreset] = useState<string>(
        isCustomAngleInitial ? 'custom' : initialGrain || 'none',
    );
    const [customGrainAngle, setCustomGrainAngle] = useState<string>(
        isCustomAngleInitial ? initialGrain.replace('angle:', '') : '90',
    );

    const [savingConfig, setSavingConfig] = useState(false);
    const [confirming, setConfirming] = useState(false);

    useEffect(() => {
        setName(pattern.name);
        setQuantity(pattern.quantity);
        setRotationMode(pattern.rotation_rules.mode);
        setStepDeg(pattern.rotation_rules.step_deg ?? 180);
        setMinDeg(pattern.rotation_rules.min_deg ?? 0);
        setMaxDeg(pattern.rotation_rules.max_deg ?? 360);

        const g = pattern.grain_direction ?? '';
        if (g.startsWith('angle:')) {
            setGrainPreset('custom');
            setCustomGrainAngle(g.replace('angle:', ''));
        } else {
            setGrainPreset(g || 'none');
        }
    }, [pattern]);

    const buildRotationPayload = (): RotationRules => {
        if (rotationMode === 'locked') {
            return {
                mode: 'locked',
                min_deg: minDeg,
                max_deg: minDeg,
                step_deg: null,
                allowed_angles: [minDeg],
            };
        }
        if (rotationMode === 'step') {
            return {
                mode: 'step',
                min_deg: 0,
                max_deg: 360,
                step_deg: stepDeg,
                allowed_angles: null,
            };
        }
        if (rotationMode === 'range') {
            return {
                mode: 'range',
                min_deg: minDeg,
                max_deg: maxDeg,
                step_deg: null,
                allowed_angles: null,
            };
        }
        return {
            mode: 'free',
            min_deg: 0,
            max_deg: 360,
            step_deg: null,
            allowed_angles: null,
        };
    };

    const resolveGrainPayload = (): string | null => {
        if (grainPreset === 'none' || grainPreset === '') {
            return null;
        }
        if (grainPreset === 'custom') {
            const parsed = parseFloat(customGrainAngle);
            return Number.isFinite(parsed) ? `angle:${parsed}` : 'angle:0';
        }
        return grainPreset;
    };

    const handleSaveConfig = (event: FormEvent) => {
        event.preventDefault();
        setSavingConfig(true);

        router.patch(
            `/garment-models/${garmentModelId}/patterns/${pattern.id}/config`,
            {
                name: name.trim(),
                quantity: Math.max(1, Math.round(quantity)),
                rotation_rules: buildRotationPayload(),
                grain_direction: resolveGrainPayload(),
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingConfig(false),
            },
        );
    };

    const canConfirm =
        polygonIsValid &&
        !hasUnsavedPolygonChanges &&
        pattern.is_calibrated &&
        pattern.polygon_data !== null &&
        pattern.polygon_data.length >= 3;

    const handleConfirmPattern = () => {
        if (!canConfirm || confirming) {
            return;
        }
        setConfirming(true);
        router.post(
            `/garment-patterns/${pattern.id}/confirm`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setConfirming(false),
            },
        );
    };

    return (
        <section
            aria-labelledby="pattern-config-heading"
            className="space-y-4 rounded-[4px] border border-[#DFDACF] bg-white p-5"
        >
            <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Step 3 &middot; Pattern Configuration &amp; Confirmation
                </p>
                <h2
                    id="pattern-config-heading"
                    className="mt-0.5 font-sans text-base font-bold text-[#252525]"
                >
                    Aturan Produksi &amp; Konfirmasi Pattern
                </h2>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-3">
                <div>
                    <label
                        htmlFor="pat-name"
                        className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Pattern Name
                    </label>
                    <input
                        id="pat-name"
                        type="text"
                        required
                        maxLength={150}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                    <div>
                        <label
                            htmlFor="pat-qty"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Quantity (pcs)
                        </label>
                        <input
                            id="pat-qty"
                            type="number"
                            min={1}
                            max={500}
                            required
                            value={quantity}
                            onChange={(e) =>
                                setQuantity(
                                    Math.max(
                                        1,
                                        parseInt(e.target.value, 10) || 1,
                                    ),
                                )
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="pat-rot-mode"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Rotation Rules
                        </label>
                        <select
                            id="pat-rot-mode"
                            value={rotationMode}
                            onChange={(e) =>
                                setRotationMode(
                                    e.target.value as RotationConstraintMode,
                                )
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        >
                            <option value="free">Bebas 0°–360°</option>
                            <option value="step">Bertahap (Step)</option>
                            <option value="locked">Terkunci (Locked)</option>
                            <option value="range">Rentang Sudut</option>
                        </select>
                    </div>
                </div>

                {rotationMode === 'step' && (
                    <div>
                        <label
                            htmlFor="pat-step-deg"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Interval Sudut Rotasi
                        </label>
                        <select
                            id="pat-step-deg"
                            value={stepDeg}
                            onChange={(e) => setStepDeg(Number(e.target.value))}
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#252525]"
                        >
                            <option value={180}>
                                180° (0° &amp; 180° — searah serat kain)
                            </option>
                            <option value={90}>
                                90° (0°, 90°, 180°, 270°)
                            </option>
                            <option value={45}>45° (8 arah rotasi)</option>
                        </select>
                    </div>
                )}

                {rotationMode === 'locked' && (
                    <div>
                        <label
                            htmlFor="pat-locked-deg"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Sudut Terkunci (°)
                        </label>
                        <input
                            id="pat-locked-deg"
                            type="number"
                            min={0}
                            max={359}
                            value={minDeg}
                            onChange={(e) =>
                                setMinDeg(parseFloat(e.target.value) || 0)
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525]"
                        />
                    </div>
                )}

                {rotationMode === 'range' && (
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label
                                htmlFor="pat-min-deg"
                                className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Min (°)
                            </label>
                            <input
                                id="pat-min-deg"
                                type="number"
                                min={-360}
                                max={360}
                                value={minDeg}
                                onChange={(e) =>
                                    setMinDeg(parseFloat(e.target.value) || 0)
                                }
                                className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525]"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="pat-max-deg"
                                className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Max (°)
                            </label>
                            <input
                                id="pat-max-deg"
                                type="number"
                                min={-360}
                                max={360}
                                value={maxDeg}
                                onChange={(e) =>
                                    setMaxDeg(parseFloat(e.target.value) || 0)
                                }
                                className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525]"
                            />
                        </div>
                    </div>
                )}

                <div>
                    <label
                        htmlFor="pat-grain"
                        className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Grain Direction{' '}
                        <span className="font-normal text-[#6E6B64]">
                            (Opsional)
                        </span>
                    </label>
                    <select
                        id="pat-grain"
                        value={grainPreset}
                        onChange={(e) => setGrainPreset(e.target.value)}
                        className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                    >
                        <option value="none">
                            Tidak ditentukan (Opsional)
                        </option>
                        <option value="vertical">
                            Vertical / Lengthwise (90°)
                        </option>
                        <option value="horizontal">
                            Horizontal / Crosswise (0°)
                        </option>
                        <option value="bidirectional">
                            Bidirectional (0° / 180°)
                        </option>
                        <option value="bias">True Bias (45°)</option>
                        <option value="custom">Sudut Custom (°)</option>
                    </select>
                </div>

                {grainPreset === 'custom' && (
                    <div>
                        <label
                            htmlFor="pat-grain-angle"
                            className="block text-[11px] font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Sudut Serat Kain (0°–360°)
                        </label>
                        <input
                            id="pat-grain-angle"
                            type="number"
                            min={0}
                            max={360}
                            step="0.5"
                            value={customGrainAngle}
                            onChange={(e) =>
                                setCustomGrainAngle(e.target.value)
                            }
                            className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 text-xs font-semibold text-[#252525]"
                        />
                    </div>
                )}

                <button
                    type="submit"
                    disabled={savingConfig}
                    className="w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-4 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525] hover:bg-white disabled:opacity-50"
                >
                    {savingConfig
                        ? 'Menyimpan Konfigurasi...'
                        : 'Simpan Konfigurasi Pattern'}
                </button>
            </form>

            {/* Final Confirmation Gate */}
            <div className="border-t border-[#EFECE3] pt-4">
                {pattern.is_confirmed && !hasUnsavedPolygonChanges ? (
                    <div className="rounded-[2px] border border-[#2F6B48]/35 bg-[#EDF5F0] px-3.5 py-2.5 text-xs font-semibold text-[#1F5135]">
                        Pattern telah dikonfirmasi &amp; siap digunakan dalam
                        garment model.
                    </div>
                ) : (
                    <div className="space-y-2">
                        {!canConfirm && (
                            <p className="text-[11px] leading-relaxed text-[#8A5A0A]">
                                {hasUnsavedPolygonChanges
                                    ? 'Simpan perubahan geometri polygon terlebih dahulu sebelum konfirmasi.'
                                    : !pattern.is_calibrated
                                      ? 'Lakukan kalibrasi dimensi fisik (Step 2) sebelum mengonfirmasi pattern.'
                                      : 'Pastikan polygon memiliki minimal 3 titik valid tanpa self-intersection.'}
                            </p>
                        )}
                        <button
                            type="button"
                            disabled={!canConfirm || confirming}
                            onClick={handleConfirmPattern}
                            className="w-full cursor-pointer rounded-[2px] bg-[#DD3910] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            {confirming
                                ? 'Mengonfirmasi Pattern...'
                                : 'Konfirmasi Pattern untuk Garment Model'}
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
