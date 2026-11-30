import { useState } from 'react';
import type { TrayPieceItem, WorkspacePatternTemplate } from './types';

interface PatternTrayProps {
    items: TrayPieceItem[];
    onPlaceOne: (trayId: string) => void;
    onPlaceAll: () => void;
    onRemoveTrayItem: (trayId: string) => void;
    onOpenLibrary: () => void;
}

export function PatternTray({
    items,
    onPlaceOne,
    onPlaceAll,
    onRemoveTrayItem,
    onOpenLibrary,
}: PatternTrayProps) {
    const [collapsed, setCollapsed] = useState(false);

    const totalUnplaced = items.reduce((sum, item) => sum + item.quantity, 0);

    const renderThumbnail = (template: WorkspacePatternTemplate) => (
        <svg
            viewBox={`0 0 ${template.width} ${template.height}`}
            className="max-h-full max-w-full"
            aria-hidden="true"
        >
            <path
                d={template.path}
                fill="#FFFFFF"
                stroke="#252525"
                strokeWidth={4}
                strokeLinejoin="round"
            />
        </svg>
    );

    return (
        <section
            aria-label="Pattern Tray"
            className="border-t border-[#DFDACF] bg-[#FAF8F2]"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-5">
                <button
                    type="button"
                    onClick={() => setCollapsed((prev) => !prev)}
                    aria-expanded={!collapsed}
                    className="flex cursor-pointer items-center gap-2 text-left"
                >
                    <span className="text-xs font-bold tracking-wide text-[#252525] uppercase">
                        Pattern Tray
                    </span>
                    <span className="rounded-[2px] border border-[#DFDACF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6E6B64] tabular-nums">
                        {totalUnplaced} unplaced
                    </span>
                    <span className="text-[11px] font-medium text-[#6E6B64]">
                        {collapsed ? 'Expand \u25B4' : 'Collapse \u25BE'}
                    </span>
                </button>

                <div className="flex items-center gap-2">
                    {totalUnplaced > 0 && (
                        <button
                            type="button"
                            onClick={onPlaceAll}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                        >
                            Place All on Canvas
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onOpenLibrary}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        + Add Patterns
                    </button>
                </div>
            </div>

            {!collapsed && (
                <div className="border-t border-[#EFECE3] px-4 py-3 sm:px-5">
                    {items.length > 0 ? (
                        <div className="flex gap-3 overflow-x-auto pb-1">
                            {items.map((item) => (
                                <div
                                    key={item.trayId}
                                    className="flex w-44 shrink-0 flex-col justify-between rounded-[2px] border border-[#DFDACF] bg-white p-2.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-[10px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                                            {item.template.code}
                                        </span>
                                        <span className="rounded-[2px] bg-[#F3F1E9] px-1.5 py-0.5 text-[10px] font-bold text-[#252525] tabular-nums">
                                            &times;{item.quantity}
                                        </span>
                                    </div>

                                    <div className="my-2 flex h-12 items-center justify-center rounded-[2px] border border-[#EFECE3] bg-[#FAF8F2] p-1">
                                        {renderThumbnail(item.template)}
                                    </div>

                                    <div>
                                        <p className="truncate text-xs font-bold text-[#252525]">
                                            {item.template.name}
                                        </p>
                                        <p className="truncate text-[10px] text-[#6E6B64]">
                                            {item.template.variantName}
                                        </p>
                                    </div>

                                    <div className="mt-2.5 flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onPlaceOne(item.trayId)
                                            }
                                            className="flex-1 cursor-pointer rounded-[2px] bg-[#252525] py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#DD3910]"
                                        >
                                            Place
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRemoveTrayItem(item.trayId)
                                            }
                                            aria-label={`Remove ${item.template.name} from tray`}
                                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] px-2 py-1 text-[11px] font-semibold text-[#6E6B64] hover:border-[#DC2626] hover:text-[#DC2626]"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-[#6E6B64]">
                            <span>
                                All project pattern pieces are currently placed
                                on the fabric canvas.
                            </span>
                            <span className="text-[11px]">
                                Tip: select a piece and click &ldquo;To
                                Tray&rdquo; to park it here, or add more from
                                Pattern Library.
                            </span>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
