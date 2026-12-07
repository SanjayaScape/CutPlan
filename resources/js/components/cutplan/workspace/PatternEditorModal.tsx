import { useState, type ChangeEvent, type FormEvent } from 'react';
import type {
    GarmentCategoryId,
    GarmentVariant,
    WorkspacePatternTemplate,
} from './types';

export type PatternShapePreset = 'rectangle' | 'panel' | 'sleeve' | 'collar';

interface EditablePieceDraft {
    id: string;
    name: string;
    code: string;
    widthCm: number;
    heightCm: number;
    shape: PatternShapePreset;
    customPath?: string;
}

interface PatternEditorModalProps {
    open: boolean;
    mode: 'create' | 'edit';
    categoryId: GarmentCategoryId;
    initialVariant?: GarmentVariant | null;
    onClose: () => void;
    onSave: (variant: GarmentVariant) => void;
}

const SVG_UNITS_PER_CM = 3;

function buildGeometryForShape(
    shape: PatternShapePreset,
    width: number,
    height: number,
    customPath?: string,
): {
    path: string;
    seamPath: string;
    polygon: Array<[number, number]>;
    grainLine: { x1: number; y1: number; x2: number; y2: number };
} {
    const pad = 6;
    const w = Math.max(36, Math.round(width));
    const h = Math.max(36, Math.round(height));
    const grainLine = {
        x1: Math.round(w / 2),
        y1: Math.round(h * 0.22),
        x2: Math.round(w / 2),
        y2: Math.round(h * 0.78),
    };

    if (customPath) {
        return {
            path: customPath,
            seamPath: customPath,
            polygon: [
                [pad, pad],
                [w - pad, pad],
                [w - pad, h - pad],
                [pad, h - pad],
            ],
            grainLine,
        };
    }

    if (shape === 'sleeve') {
        const path = `M ${Math.round(w * 0.18)} ${Math.round(h * 0.22)} C ${Math.round(w * 0.35)} ${pad}, ${Math.round(w * 0.65)} ${pad}, ${Math.round(w * 0.82)} ${Math.round(h * 0.22)} L ${Math.round(w * 0.92)} ${h - pad} L ${Math.round(w * 0.08)} ${h - pad} Z`;
        return {
            path,
            seamPath: path,
            polygon: [
                [Math.round(w * 0.2), Math.round(h * 0.18)],
                [Math.round(w * 0.5), pad],
                [Math.round(w * 0.8), Math.round(h * 0.18)],
                [Math.round(w * 0.92), h - pad],
                [Math.round(w * 0.08), h - pad],
            ],
            grainLine,
        };
    }

    if (shape === 'collar') {
        const path = `M ${Math.round(w * 0.12)} ${pad} Q ${Math.round(w * 0.5)} ${Math.round(h * 0.32)} ${Math.round(w * 0.88)} ${pad} L ${w - pad} ${h - pad} Q ${Math.round(w * 0.5)} ${Math.round(h * 0.78)} ${pad} ${h - pad} Z`;
        return {
            path,
            seamPath: path,
            polygon: [
                [Math.round(w * 0.12), pad],
                [Math.round(w * 0.88), pad],
                [w - pad, h - pad],
                [pad, h - pad],
            ],
            grainLine,
        };
    }

    if (shape === 'panel') {
        const path = `M ${pad} ${pad} L ${Math.round(w * 0.68)} ${pad} L ${w - pad} ${Math.round(h * 0.22)} L ${Math.round(w * 0.92)} ${h - pad} L ${pad} ${h - pad} Z`;
        return {
            path,
            seamPath: path,
            polygon: [
                [pad, pad],
                [Math.round(w * 0.68), pad],
                [w - pad, Math.round(h * 0.22)],
                [Math.round(w * 0.92), h - pad],
                [pad, h - pad],
            ],
            grainLine,
        };
    }

    const path = `M ${pad} ${pad} L ${w - pad} ${pad} L ${w - pad} ${h - pad} L ${pad} ${h - pad} Z`;
    return {
        path,
        seamPath: path,
        polygon: [
            [pad, pad],
            [w - pad, pad],
            [w - pad, h - pad],
            [pad, h - pad],
        ],
        grainLine,
    };
}

function toDrafts(variant?: GarmentVariant | null): EditablePieceDraft[] {
    if (!variant || variant.pieces.length === 0) {
        return [
            {
                id: `piece-${Date.now()}-1`,
                name: 'Front Panel',
                code: 'CTM-01',
                widthCm: 45,
                heightCm: 65,
                shape: 'panel',
            },
            {
                id: `piece-${Date.now()}-2`,
                name: 'Back Panel',
                code: 'CTM-02',
                widthCm: 48,
                heightCm: 68,
                shape: 'rectangle',
            },
        ];
    }

    return variant.pieces.map((piece) => ({
        id: piece.id,
        name: piece.name,
        code: piece.code,
        widthCm: Math.max(5, Math.round(piece.width / SVG_UNITS_PER_CM)),
        heightCm: Math.max(5, Math.round(piece.height / SVG_UNITS_PER_CM)),
        shape: 'panel',
        customPath: piece.path,
    }));
}

export function PatternEditorModal({
    open,
    mode,
    categoryId,
    initialVariant,
    onClose,
    onSave,
}: PatternEditorModalProps) {
    const [name, setName] = useState(initialVariant?.name ?? '');
    const [description, setDescription] = useState(
        initialVariant?.description ?? '',
    );
    const [pieces, setPieces] = useState<EditablePieceDraft[]>(() =>
        toDrafts(initialVariant),
    );
    const [error, setError] = useState('');

    if (!open) {
        return null;
    }

    const handleAddPiece = () => {
        const nextIndex = pieces.length + 1;
        setPieces((prev) => [
            ...prev,
            {
                id: `piece-${Date.now()}-${nextIndex}`,
                name: `Piece ${nextIndex}`,
                code: `PT-${String(nextIndex).padStart(2, '0')}`,
                widthCm: 35,
                heightCm: 50,
                shape: 'rectangle',
            },
        ]);
    };

    const handleRemovePiece = (id: string) => {
        if (pieces.length <= 1) {
            return;
        }
        setPieces((prev) => prev.filter((p) => p.id !== id));
    };

    const handlePieceChange = <K extends keyof EditablePieceDraft>(
        id: string,
        key: K,
        value: EditablePieceDraft[K],
    ) => {
        setPieces((prev) =>
            prev.map((p) => (p.id === id ? { ...p, [key]: value } : p)),
        );
    };

    const handleSvgUpload = (
        pieceId: string,
        e: ChangeEvent<HTMLInputElement>,
    ) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== 'string') {
                return;
            }
            const match = reader.result.match(/\bd=["']([^"']+)["']/i);
            if (match && match[1]) {
                handlePieceChange(pieceId, 'customPath', match[1]);
            }
        };
        reader.readAsText(file);
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) {
            setError('Please enter a pattern design name.');
            return;
        }

        const resolvedCategoryId: GarmentCategoryId =
            mode === 'create'
                ? categoryId
                : (initialVariant?.categoryId ?? categoryId);
        const variantId = initialVariant?.id ?? `custom-${Date.now()}`;
        const categoryLabel =
            resolvedCategoryId.charAt(0).toUpperCase() +
            resolvedCategoryId.slice(1);

        const templates: WorkspacePatternTemplate[] = pieces.map(
            (draft, idx) => {
                const width = Math.max(
                    36,
                    Math.round((draft.widthCm || 30) * SVG_UNITS_PER_CM),
                );
                const height = Math.max(
                    36,
                    Math.round((draft.heightCm || 40) * SVG_UNITS_PER_CM),
                );
                const geometry = buildGeometryForShape(
                    draft.shape,
                    width,
                    height,
                    draft.customPath,
                );

                return {
                    id: draft.id || `${variantId}-piece-${idx + 1}`,
                    categoryId: resolvedCategoryId,
                    categoryLabel,
                    variantName: trimmedName,
                    name: draft.name.trim() || `Piece ${idx + 1}`,
                    code: draft.code.trim() || `PT-0${idx + 1}`,
                    width,
                    height,
                    path: geometry.path,
                    seamPath: geometry.seamPath,
                    grainLine: geometry.grainLine,
                    polygon: geometry.polygon,
                    tint: '#FAF8F2',
                };
            },
        );

        onSave({
            id: variantId,
            categoryId: resolvedCategoryId,
            name: trimmedName,
            description:
                description.trim() ||
                `${templates.length} custom pattern pieces`,
            pieces: templates,
        });
        onClose();
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pattern-editor-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
            <form
                onSubmit={handleSubmit}
                className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9]"
            >
                <div className="border-b border-[#DFDACF] px-6 py-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                        {mode === 'create'
                            ? 'New Pattern Design'
                            : 'Customize Pattern'}
                    </p>
                    <h3
                        id="pattern-editor-title"
                        className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                    >
                        {mode === 'create'
                            ? 'Create Custom Pattern'
                            : `Edit ${initialVariant?.name ?? 'Pattern'}`}
                    </h3>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="pattern-design-name"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Design Name
                            </label>
                            <input
                                id="pattern-design-name"
                                type="text"
                                placeholder="e.g. Boxy Work Overshirt"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    if (error) {
                                        setError('');
                                    }
                                }}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                            {error && (
                                <p className="text-xs font-medium text-[#DD3910]">
                                    {error}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="pattern-design-desc"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Description
                            </label>
                            <input
                                id="pattern-design-desc"
                                type="text"
                                placeholder="e.g. Custom block with dropped shoulder"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-3 border-t border-[#DFDACF] pt-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold tracking-[0.12em] text-[#252525] uppercase">
                                Pattern Pieces ({pieces.length})
                            </p>
                            <button
                                type="button"
                                onClick={handleAddPiece}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                            >
                                + Add Piece
                            </button>
                        </div>

                        <div className="space-y-3">
                            {pieces.map((piece, idx) => {
                                const previewW = Math.max(
                                    36,
                                    Math.round(
                                        (piece.widthCm || 30) *
                                            SVG_UNITS_PER_CM,
                                    ),
                                );
                                const previewH = Math.max(
                                    36,
                                    Math.round(
                                        (piece.heightCm || 40) *
                                            SVG_UNITS_PER_CM,
                                    ),
                                );
                                const geo = buildGeometryForShape(
                                    piece.shape,
                                    previewW,
                                    previewH,
                                    piece.customPath,
                                );

                                return (
                                    <div
                                        key={piece.id}
                                        className="flex flex-col gap-3 rounded-[4px] border border-[#DFDACF] bg-white p-4 sm:flex-row sm:items-center"
                                    >
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-1.5">
                                            <svg
                                                viewBox={`0 0 ${previewW} ${previewH}`}
                                                className="max-h-full max-w-full"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    d={geo.path}
                                                    fill="#FFF4F0"
                                                    stroke="#DD3910"
                                                    strokeWidth={3}
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                        </div>

                                        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-semibold text-[#6E6B64] uppercase">
                                                    Piece #{idx + 1} Name
                                                </label>
                                                <input
                                                    type="text"
                                                    value={piece.name}
                                                    onChange={(e) =>
                                                        handlePieceChange(
                                                            piece.id,
                                                            'name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-semibold text-[#6E6B64] uppercase">
                                                    Width (cm)
                                                </label>
                                                <input
                                                    type="number"
                                                    min={5}
                                                    max={200}
                                                    value={piece.widthCm}
                                                    onChange={(e) =>
                                                        handlePieceChange(
                                                            piece.id,
                                                            'widthCm',
                                                            Number(
                                                                e.target.value,
                                                            ) || 10,
                                                        )
                                                    }
                                                    className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-semibold text-[#6E6B64] uppercase">
                                                    Height (cm)
                                                </label>
                                                <input
                                                    type="number"
                                                    min={5}
                                                    max={250}
                                                    value={piece.heightCm}
                                                    onChange={(e) =>
                                                        handlePieceChange(
                                                            piece.id,
                                                            'heightCm',
                                                            Number(
                                                                e.target.value,
                                                            ) || 10,
                                                        )
                                                    }
                                                    className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:outline-none"
                                                />
                                            </div>

                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-semibold text-[#6E6B64] uppercase">
                                                    Base Shape
                                                </label>
                                                <select
                                                    value={piece.shape}
                                                    onChange={(e) => {
                                                        handlePieceChange(
                                                            piece.id,
                                                            'customPath',
                                                            undefined,
                                                        );
                                                        handlePieceChange(
                                                            piece.id,
                                                            'shape',
                                                            e.target
                                                                .value as PatternShapePreset,
                                                        );
                                                    }}
                                                    className="mt-1 w-full rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-xs text-[#252525] focus:border-[#DD3910] focus:outline-none"
                                                >
                                                    <option value="panel">
                                                        Garment Panel
                                                    </option>
                                                    <option value="rectangle">
                                                        Rectangle Block
                                                    </option>
                                                    <option value="sleeve">
                                                        Tapered Sleeve
                                                    </option>
                                                    <option value="collar">
                                                        Curved Collar
                                                    </option>
                                                </select>
                                            </div>

                                            <div className="col-span-2 flex items-end justify-between gap-2">
                                                <label className="inline-flex cursor-pointer items-center rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#252525] hover:border-[#DD3910]">
                                                    <span>Upload SVG</span>
                                                    <input
                                                        type="file"
                                                        accept=".svg"
                                                        onChange={(e) =>
                                                            handleSvgUpload(
                                                                piece.id,
                                                                e,
                                                            )
                                                        }
                                                        className="sr-only"
                                                    />
                                                </label>

                                                {pieces.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemovePiece(
                                                                piece.id,
                                                            )
                                                        }
                                                        className="cursor-pointer text-[11px] font-semibold text-[#DD3910] hover:underline"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-[#DFDACF] px-6 py-4">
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
                        {mode === 'create'
                            ? 'Save New Pattern'
                            : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}
