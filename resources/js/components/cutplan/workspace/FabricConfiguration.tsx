import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { FabricConfig, FabricUnit } from './types';
import { formatMeasure, fromCm, toCm } from './units';

interface FabricConfigurationProps {
    config: FabricConfig;
    onChange: (next: FabricConfig) => void;
    onContinue: () => void;
}

export function FabricConfiguration({
    config,
    onChange,
    onContinue,
}: FabricConfigurationProps) {
    const [error, setError] = useState('');
    const shapeType = config.shapeType ?? 'rectangle';

    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        if (!file.type.startsWith('image/')) {
            setError('Please select a valid image file (PNG, JPG, WebP, SVG).');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setError('');
                onChange({
                    ...config,
                    shapeType: 'custom',
                    customImageUrl: reader.result,
                    customImageName: file.name,
                });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleUnitChange = (nextUnit: FabricUnit) => {
        if (nextUnit === config.unit) {
            return;
        }
        const widthCm = toCm(config.width, config.unit);
        const lengthCm = toCm(config.length, config.unit);
        const marginCm = toCm(config.edgeMargin, config.unit);
        const spacingCm = toCm(config.minSpacing, config.unit);

        onChange({
            ...config,
            unit: nextUnit,
            width: fromCm(widthCm, nextUnit),
            length: fromCm(lengthCm, nextUnit),
            edgeMargin: fromCm(marginCm, nextUnit),
            minSpacing: fromCm(spacingCm, nextUnit),
        });
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!Number.isFinite(config.width) || config.width <= 0) {
            setError('Fabric width must be greater than 0.');
            return;
        }
        if (!Number.isFinite(config.length) || config.length <= 0) {
            setError('Fabric length must be greater than 0.');
            return;
        }
        if (
            config.edgeMargin < 0 ||
            config.edgeMargin * 2 >= Math.min(config.width, config.length)
        ) {
            setError(
                'Edge margin must be non-negative and fit within the fabric sheet.',
            );
            return;
        }
        if (config.minSpacing < 0) {
            setError('Minimum spacing cannot be negative.');
            return;
        }
        setError('');
        onContinue();
    };

    // Proportional preview box calculation (Length on horizontal axis, Width on vertical axis)
    const safeLength = Math.max(1, toCm(config.length || 240, config.unit));
    const safeWidth = Math.max(1, toCm(config.width || 150, config.unit));
    const ratio = Math.min(Math.max(safeLength / safeWidth, 0.35), 3.2);
    const maxPreviewW = 360;
    const maxPreviewH = 220;

    let previewW = maxPreviewW;
    let previewH = previewW / ratio;
    if (previewH > maxPreviewH) {
        previewH = maxPreviewH;
        previewW = previewH * ratio;
    }

    const marginRatioX = Math.min(
        0.35,
        toCm(Math.max(0, config.edgeMargin), config.unit) / safeLength,
    );
    const marginRatioY = Math.min(
        0.35,
        toCm(Math.max(0, config.edgeMargin), config.unit) / safeWidth,
    );

    const stepValue =
        config.unit === 'm' ? 0.05 : config.unit === 'mm' ? 10 : 1;

    return (
        <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10"
        >
            {/* Left — numeric inputs */}
            <div className="space-y-6 rounded-[4px] border border-[#DFDACF] bg-white p-6 sm:p-8 lg:col-span-7">
                <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        Step 01 &middot; Fabric Canvas
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-4xl">
                        Configure Fabric Dimensions
                    </h2>
                    <p className="mt-1.5 text-sm text-[#6E6B64]">
                        These measurements define the usable fabric roll area
                        and placement constraints on your cutting canvas.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="rounded-[2px] border border-[#DD3910] bg-[#FFF4F0] px-3.5 py-2.5 text-xs font-medium text-[#DD3910]"
                    >
                        {error}
                    </div>
                )}

                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <label
                            htmlFor="setup-project-name"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Project Name
                        </label>
                        <input
                            id="setup-project-name"
                            type="text"
                            placeholder="e.g. Summer Linen Collection"
                            value={config.projectName}
                            onChange={(e) =>
                                onChange({
                                    ...config,
                                    projectName: e.target.value,
                                })
                            }
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div>
                        <span className="block text-xs font-semibold tracking-wide text-[#252525] uppercase">
                            Fabric Shape
                        </span>
                        <div
                            role="radiogroup"
                            aria-label="Fabric shape"
                            className="mt-1.5 inline-grid grid-cols-2 rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] p-0.5"
                        >
                            <button
                                type="button"
                                role="radio"
                                aria-checked={shapeType === 'rectangle'}
                                onClick={() =>
                                    onChange({
                                        ...config,
                                        shapeType: 'rectangle',
                                    })
                                }
                                className={`cursor-pointer rounded-[2px] px-4 py-1.5 text-xs font-semibold transition-colors ${
                                    shapeType === 'rectangle'
                                        ? 'bg-[#DD3910] text-white'
                                        : 'text-[#6E6B64] hover:text-[#252525]'
                                }`}
                            >
                                Rectangular Sheet
                            </button>
                            <button
                                type="button"
                                role="radio"
                                aria-checked={shapeType === 'custom'}
                                onClick={() =>
                                    onChange({
                                        ...config,
                                        shapeType: 'custom',
                                    })
                                }
                                className={`cursor-pointer rounded-[2px] px-4 py-1.5 text-xs font-semibold transition-colors ${
                                    shapeType === 'custom'
                                        ? 'bg-[#DD3910] text-white'
                                        : 'text-[#6E6B64] hover:text-[#252525]'
                                }`}
                            >
                                Custom / Irregular Image
                            </button>
                        </div>

                        {shapeType === 'custom' && (
                            <div className="mt-3 rounded-[2px] border border-dashed border-[#C9C2B2] bg-[#FAF8F2] p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-[#252525]">
                                            {config.customImageName
                                                ? `Selected: ${config.customImageName}`
                                                : 'Upload an image of your irregular fabric piece'}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-[#6E6B64]">
                                            Supports PNG, JPG, WebP, or SVG
                                            (previewed locally in browser).
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <label className="cursor-pointer rounded-[2px] bg-[#252525] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DD3910]">
                                            <span>
                                                {config.customImageUrl
                                                    ? 'Replace Image'
                                                    : 'Upload Image'}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageUpload}
                                                className="sr-only"
                                            />
                                        </label>
                                        {config.customImageUrl && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onChange({
                                                        ...config,
                                                        customImageUrl:
                                                            undefined,
                                                        customImageName:
                                                            undefined,
                                                    })
                                                }
                                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#6E6B64] hover:text-[#DD3910]"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <span className="block text-xs font-semibold tracking-wide text-[#252525] uppercase">
                            Measurement Unit
                        </span>
                        <div
                            role="radiogroup"
                            aria-label="Measurement unit"
                            className="mt-1.5 inline-grid grid-cols-3 rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] p-0.5"
                        >
                            {(['cm', 'mm', 'm'] as FabricUnit[]).map((u) => (
                                <button
                                    key={u}
                                    type="button"
                                    role="radio"
                                    aria-checked={config.unit === u}
                                    onClick={() => handleUnitChange(u)}
                                    className={`cursor-pointer rounded-[2px] px-4 py-1.5 text-xs font-semibold uppercase transition-colors ${
                                        config.unit === u
                                            ? 'bg-[#DD3910] text-white'
                                            : 'text-[#6E6B64] hover:text-[#252525]'
                                    }`}
                                >
                                    {u}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="setup-fabric-length"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Fabric Length ({config.unit})
                            </label>
                            <input
                                id="setup-fabric-length"
                                type="number"
                                step={stepValue}
                                min={0.1}
                                placeholder={
                                    config.unit === 'm'
                                        ? '2.4'
                                        : config.unit === 'mm'
                                          ? '2400'
                                          : '240'
                                }
                                value={config.length || ''}
                                onChange={(e) => {
                                    setError('');
                                    onChange({
                                        ...config,
                                        length:
                                            Number.parseFloat(e.target.value) ||
                                            0,
                                    });
                                }}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="setup-fabric-width"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Fabric Width ({config.unit})
                            </label>
                            <input
                                id="setup-fabric-width"
                                type="number"
                                step={stepValue}
                                min={0.1}
                                placeholder={
                                    config.unit === 'm'
                                        ? '1.5'
                                        : config.unit === 'mm'
                                          ? '1500'
                                          : '150'
                                }
                                value={config.width || ''}
                                onChange={(e) => {
                                    setError('');
                                    onChange({
                                        ...config,
                                        width:
                                            Number.parseFloat(e.target.value) ||
                                            0,
                                    });
                                }}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-[#EFECE3] pt-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="setup-edge-margin"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Edge Margin ({config.unit}, optional)
                            </label>
                            <input
                                id="setup-edge-margin"
                                type="number"
                                step={stepValue}
                                min={0}
                                placeholder={
                                    config.unit === 'm'
                                        ? '0.02'
                                        : config.unit === 'mm'
                                          ? '20'
                                          : '2'
                                }
                                value={config.edgeMargin}
                                onChange={(e) => {
                                    setError('');
                                    onChange({
                                        ...config,
                                        edgeMargin: Math.max(
                                            0,
                                            Number.parseFloat(e.target.value) ||
                                                0,
                                        ),
                                    });
                                }}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="setup-min-spacing"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Min. Pattern Spacing ({config.unit}, optional)
                            </label>
                            <input
                                id="setup-min-spacing"
                                type="number"
                                step={stepValue}
                                min={0}
                                placeholder={
                                    config.unit === 'm'
                                        ? '0.02'
                                        : config.unit === 'mm'
                                          ? '20'
                                          : '2'
                                }
                                value={config.minSpacing}
                                onChange={(e) => {
                                    setError('');
                                    onChange({
                                        ...config,
                                        minSpacing: Math.max(
                                            0,
                                            Number.parseFloat(e.target.value) ||
                                                0,
                                        ),
                                    });
                                }}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#DD3910] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end border-t border-[#EFECE3] pt-5">
                    <button
                        type="submit"
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        Continue to Pattern Selection &rarr;
                    </button>
                </div>
            </div>

            {/* Right — proportional fabric sheet preview */}
            <div className="flex flex-col justify-between rounded-[4px] border border-[#DFDACF] bg-[#FAF8F2] p-6 sm:p-8 lg:col-span-5">
                <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#6E6B64] uppercase">
                        Fabric Sheet Proportions
                    </p>
                    <p className="mt-1 text-xs text-[#6E6B64]">
                        Visualizes the rectangular cutting area defined by your
                        dimensions.
                    </p>
                </div>

                <div className="my-8 flex min-h-[250px] flex-col items-center justify-center">
                    <div
                        className="relative flex items-center justify-center overflow-hidden border border-[#252525] bg-white transition-all duration-200"
                        style={{
                            width: `${Math.round(previewW)}px`,
                            height: `${Math.round(previewH)}px`,
                        }}
                    >
                        {shapeType === 'custom' && config.customImageUrl && (
                            <img
                                src={config.customImageUrl}
                                alt="Uploaded custom fabric shape preview"
                                className="absolute inset-0 h-full w-full object-contain p-2 opacity-85"
                            />
                        )}

                        {/* Edge margin inset guide */}
                        {config.edgeMargin > 0 && (
                            <div
                                className="pointer-events-none absolute border border-dashed border-[#DD3910]/60"
                                style={{
                                    left: `${Math.round(previewW * marginRatioX)}px`,
                                    right: `${Math.round(previewW * marginRatioX)}px`,
                                    top: `${Math.round(previewH * marginRatioY)}px`,
                                    bottom: `${Math.round(previewH * marginRatioY)}px`,
                                }}
                            />
                        )}

                        <div className="text-center">
                            <p className="font-display text-2xl tracking-[0.04em] text-[#252525] uppercase">
                                {formatMeasure(config.length || 0, config.unit)}{' '}
                                &times;{' '}
                                {formatMeasure(config.width || 0, config.unit)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#6E6B64]">
                                Usable Cutting Area
                            </p>
                        </div>
                    </div>
                </div>

                <dl className="grid grid-cols-2 gap-3 border-t border-[#DFDACF] pt-4 text-xs">
                    <div>
                        <dt className="text-[#6E6B64]">Edge Margin</dt>
                        <dd className="mt-0.5 font-semibold text-[#252525]">
                            {formatMeasure(config.edgeMargin, config.unit)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-[#6E6B64]">Minimum Spacing</dt>
                        <dd className="mt-0.5 font-semibold text-[#252525]">
                            {formatMeasure(config.minSpacing, config.unit)}
                        </dd>
                    </div>
                </dl>
            </div>
        </form>
    );
}
