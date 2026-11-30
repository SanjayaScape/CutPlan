import { useState } from 'react';
import { AutoArrangePanel } from './AutoArrangePanel';
import { FabricProperties } from './FabricProperties';
import { PatternProperties } from './PatternProperties';
import type {
    AutoArrangeOptions,
    ConflictSummary,
    FabricConfig,
    RotationConstraint,
    WorkspaceMode,
    WorkspacePiece,
} from './types';

interface ContextPanelProps {
    mode: WorkspaceMode;
    fabricConfig: FabricConfig;
    selectedPiece: WorkspacePiece | null;
    placedCount: number;
    trayCount: number;
    conflicts: ConflictSummary;
    autoArrangeOptions: AutoArrangeOptions;
    onChangeAutoArrangeOptions: (next: AutoArrangeOptions) => void;
    hasPreview: boolean;
    previewConflicts: ConflictSummary | null;
    onRunAutoArrange: () => void;
    onApplyPreview: () => void;
    onCancelPreview: () => void;
    onMovePiece: (id: string, x: number, y: number) => void;
    onRotatePiece: (id: string, rotation: number) => void;
    onToggleLock: (id: string) => void;
    onChangeAllowedRotation: (id: string, rule: RotationConstraint) => void;
    onDuplicatePiece: (id: string) => void;
    onMoveToTray: (id: string) => void;
    onRemovePiece: (id: string) => void;
    onOpenSettings: () => void;
}

export function ContextPanel({
    mode,
    fabricConfig,
    selectedPiece,
    placedCount,
    trayCount,
    conflicts,
    autoArrangeOptions,
    onChangeAutoArrangeOptions,
    hasPreview,
    previewConflicts,
    onRunAutoArrange,
    onApplyPreview,
    onCancelPreview,
    onMovePiece,
    onRotatePiece,
    onToggleLock,
    onChangeAllowedRotation,
    onDuplicatePiece,
    onMoveToTray,
    onRemovePiece,
    onOpenSettings,
}: ContextPanelProps) {
    const [collapsed, setCollapsed] = useState(false);

    if (collapsed) {
        return (
            <aside className="flex items-center justify-between border-t border-[#DFDACF] bg-white px-4 py-2 lg:w-11 lg:shrink-0 lg:flex-col lg:border-t-0 lg:border-l lg:px-1.5 lg:py-3">
                <button
                    type="button"
                    onClick={() => setCollapsed(false)}
                    aria-label="Expand inspector panel"
                    className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2 py-1 text-[11px] font-semibold text-[#252525] hover:border-[#DD3910]"
                >
                    <span className="lg:hidden">Open Inspector</span>
                    <span className="hidden lg:inline">&larr;</span>
                </button>
            </aside>
        );
    }

    return (
        <aside
            aria-label="Context inspector panel"
            className="w-full border-t border-[#DFDACF] bg-white p-4 lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
        >
            <div className="mb-3 flex justify-end">
                <button
                    type="button"
                    onClick={() => setCollapsed(true)}
                    className="cursor-pointer text-[11px] font-medium text-[#6E6B64] hover:text-[#252525]"
                >
                    Collapse &rarr;
                </button>
            </div>

            {mode === 'ai' ? (
                <AutoArrangePanel
                    fabricConfig={fabricConfig}
                    options={autoArrangeOptions}
                    onChangeOptions={onChangeAutoArrangeOptions}
                    placedCount={placedCount}
                    hasPreview={hasPreview}
                    previewConflicts={previewConflicts}
                    onRunAutoArrange={onRunAutoArrange}
                    onApplyPreview={onApplyPreview}
                    onCancelPreview={onCancelPreview}
                />
            ) : selectedPiece ? (
                <PatternProperties
                    piece={selectedPiece}
                    fabricConfig={fabricConfig}
                    conflict={
                        conflicts.pieceConflicts[selectedPiece.instanceId]
                    }
                    onMove={onMovePiece}
                    onRotate={onRotatePiece}
                    onToggleLock={onToggleLock}
                    onChangeAllowedRotation={onChangeAllowedRotation}
                    onDuplicate={onDuplicatePiece}
                    onMoveToTray={onMoveToTray}
                    onRemove={onRemovePiece}
                />
            ) : (
                <FabricProperties
                    fabricConfig={fabricConfig}
                    placedCount={placedCount}
                    trayCount={trayCount}
                    conflicts={conflicts}
                    onOpenSettings={onOpenSettings}
                />
            )}
        </aside>
    );
}
