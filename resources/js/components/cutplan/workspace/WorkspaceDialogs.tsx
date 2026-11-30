import { useState, type FormEvent } from 'react';
import type { FabricConfig, FabricUnit } from './types';
import { formatMeasure, fromCm, toCm } from './units';

interface CanvasSettingsDialogProps {
    open: boolean;
    config: FabricConfig;
    onClose: () => void;
    onSave: (next: FabricConfig) => void;
}

export function CanvasSettingsDialog({
    open,
    config,
    onClose,
    onSave,
}: CanvasSettingsDialogProps) {
    const [draft, setDraft] = useState<FabricConfig>(config);
    const [error, setError] = useState('');

    if (!open) {
        return null;
    }

    const handleUnitChange = (nextUnit: FabricUnit) => {
        if (nextUnit === draft.unit) return;
        setDraft({
            ...draft,
            unit: nextUnit,
            width: fromCm(toCm(draft.width, draft.unit), nextUnit),
            length: fromCm(toCm(draft.length, draft.unit), nextUnit),
            edgeMargin: fromCm(toCm(draft.edgeMargin, draft.unit), nextUnit),
            minSpacing: fromCm(toCm(draft.minSpacing, draft.unit), nextUnit),
        });
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (draft.width <= 0 || draft.length <= 0) {
            setError('Width and length must be positive numbers.');
            return;
        }
        if (
            draft.edgeMargin < 0 ||
            draft.edgeMargin * 2 >= Math.min(draft.width, draft.length)
        ) {
            setError('Edge margin must fit inside the fabric sheet.');
            return;
        }
        if (draft.minSpacing < 0) {
            setError('Minimum spacing cannot be negative.');
            return;
        }
        setError('');
        onSave(draft);
        onClose();
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="canvas-settings-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6"
            >
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Canvas Settings
                </p>
                <h2
                    id="canvas-settings-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    Fabric Dimensions
                </h2>

                {error && (
                    <p className="mt-3 rounded-[2px] border border-[#DC2626] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
                        {error}
                    </p>
                )}

                <div className="mt-4 space-y-4">
                    <div>
                        <span className="block text-xs font-semibold text-[#252525] uppercase">
                            Unit
                        </span>
                        <div className="mt-1.5 inline-grid grid-cols-3 rounded-[2px] border border-[#DFDACF] bg-white p-0.5">
                            {(['cm', 'mm', 'm'] as FabricUnit[]).map((u) => (
                                <button
                                    key={u}
                                    type="button"
                                    onClick={() => handleUnitChange(u)}
                                    className={`cursor-pointer rounded-[2px] px-3.5 py-1 text-xs font-semibold uppercase ${
                                        draft.unit === u
                                            ? 'bg-[#DD3910] text-white'
                                            : 'text-[#6E6B64]'
                                    }`}
                                >
                                    {u}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label
                                htmlFor="dlg-length"
                                className="block text-xs font-semibold text-[#252525] uppercase"
                            >
                                Length ({draft.unit})
                            </label>
                            <input
                                id="dlg-length"
                                type="number"
                                step={draft.unit === 'm' ? 0.05 : 1}
                                value={draft.length || ''}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        length:
                                            Number.parseFloat(e.target.value) ||
                                            0,
                                    })
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <label
                                htmlFor="dlg-width"
                                className="block text-xs font-semibold text-[#252525] uppercase"
                            >
                                Width ({draft.unit})
                            </label>
                            <input
                                id="dlg-width"
                                type="number"
                                step={draft.unit === 'm' ? 0.05 : 1}
                                value={draft.width || ''}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        width:
                                            Number.parseFloat(e.target.value) ||
                                            0,
                                    })
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label
                                htmlFor="dlg-margin"
                                className="block text-xs font-semibold text-[#252525] uppercase"
                            >
                                Edge Margin ({draft.unit})
                            </label>
                            <input
                                id="dlg-margin"
                                type="number"
                                min={0}
                                step={draft.unit === 'm' ? 0.01 : 0.5}
                                value={draft.edgeMargin}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        edgeMargin: Math.max(
                                            0,
                                            Number.parseFloat(e.target.value) ||
                                                0,
                                        ),
                                    })
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <label
                                htmlFor="dlg-spacing"
                                className="block text-xs font-semibold text-[#252525] uppercase"
                            >
                                Min. Spacing ({draft.unit})
                            </label>
                            <input
                                id="dlg-spacing"
                                type="number"
                                min={0}
                                step={draft.unit === 'm' ? 0.01 : 0.5}
                                value={draft.minSpacing}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        minSpacing: Math.max(
                                            0,
                                            Number.parseFloat(e.target.value) ||
                                                0,
                                        ),
                                    })
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B]"
                    >
                        Apply Settings
                    </button>
                </div>
            </form>
        </div>
    );
}

interface ExportDialogProps {
    open: boolean;
    fabricConfig: FabricConfig;
    placedCount: number;
    conflictCount: number;
    onClose: () => void;
}

export function ExportDialog({
    open,
    fabricConfig,
    placedCount,
    conflictCount,
    onClose,
}: ExportDialogProps) {
    if (!open) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <div className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Export Placeholder
                </p>
                <h2
                    id="export-dialog-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    Export Cutting Plan
                </h2>

                <div className="mt-4 space-y-3 rounded-[2px] border border-[#DFDACF] bg-white p-4 text-xs">
                    <p className="leading-relaxed text-[#6E6B64]">
                        Production marker export (DXF, PLT, and scaled PDF) is
                        planned for a future backend release and is not
                        implemented in this frontend prototype.
                    </p>
                    <dl className="grid grid-cols-2 gap-2 border-t border-[#EFECE3] pt-3">
                        <div>
                            <dt className="text-[#6E6B64]">Project</dt>
                            <dd className="font-semibold text-[#252525]">
                                {fabricConfig.projectName}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[#6E6B64]">Fabric Sheet</dt>
                            <dd className="font-semibold text-[#252525]">
                                {formatMeasure(
                                    fabricConfig.length,
                                    fabricConfig.unit,
                                )}{' '}
                                &times;{' '}
                                {formatMeasure(
                                    fabricConfig.width,
                                    fabricConfig.unit,
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[#6E6B64]">Placed Pieces</dt>
                            <dd className="font-semibold text-[#252525]">
                                {placedCount}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[#6E6B64]">Conflicts</dt>
                            <dd className="font-semibold text-[#252525]">
                                {conflictCount}
                            </dd>
                        </div>
                    </dl>
                </div>

                <div className="mt-6 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B]"
                    >
                        Back to Workspace
                    </button>
                </div>
            </div>
        </div>
    );
}
