import { useMemo, useRef, useState } from 'react';
import { CanvasToolbar } from './CanvasToolbar';
import { ConflictIndicator } from './ConflictIndicator';
import { ContextPanel } from './ContextPanel';
import { FabricCanvas } from './FabricCanvas';
import {
    computeCanvasConflicts,
    generateAutoArrangeProposal,
} from './geometry';
import { PatternLibraryDrawer } from './PatternLibraryDrawer';
import { PatternTray } from './PatternTray';
import { ProjectToolbar } from './ProjectToolbar';
import type {
    AutoArrangeOptions,
    CanvasTool,
    FabricConfig,
    RotationConstraint,
    SaveStatus,
    TrayPieceItem,
    WorkspaceMode,
    WorkspacePatternTemplate,
    WorkspacePiece,
} from './types';
import { toSvgUnits } from './units';
import { CanvasSettingsDialog, ExportDialog } from './WorkspaceDialogs';

interface WorkspaceSnapshot {
    pieces: WorkspacePiece[];
    trayItems: TrayPieceItem[];
}

interface WorkspaceLayoutProps {
    initialConfig: FabricConfig;
    initialPieces: WorkspacePiece[];
    initialTrayItems: TrayPieceItem[];
}

export function createWorkspacePiece(
    template: WorkspacePatternTemplate,
    x: number,
    y: number,
    rotation = 0,
): WorkspacePiece {
    return {
        instanceId: `${template.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        templateId: template.id,
        categoryId: template.categoryId,
        categoryLabel: template.categoryLabel,
        variantName: template.variantName,
        name: template.name,
        code: template.code,
        width: template.width,
        height: template.height,
        path: template.path,
        seamPath: template.seamPath,
        grainLine: template.grainLine,
        polygon: template.polygon,
        tint: template.tint,
        x,
        y,
        rotation,
        locked: false,
        allowedRotation: 'any',
    };
}

export function WorkspaceLayout({
    initialConfig,
    initialPieces,
    initialTrayItems,
}: WorkspaceLayoutProps) {
    const [fabricConfig, setFabricConfig] =
        useState<FabricConfig>(initialConfig);
    const [pieces, setPieces] = useState<WorkspacePiece[]>(initialPieces);
    const [trayItems, setTrayItems] =
        useState<TrayPieceItem[]>(initialTrayItems);
    const [selectedId, setSelectedId] = useState<string | null>(
        initialPieces[0]?.instanceId ?? null,
    );

    const [mode, setMode] = useState<WorkspaceMode>('manual');
    const [activeTool, setActiveTool] = useState<CanvasTool>('select');
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [showGrid, setShowGrid] = useState(true);
    const [snapToGrid, setSnapToGrid] = useState(false);

    const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
    const saveTimerRef = useRef<number | null>(null);

    const [historyPast, setHistoryPast] = useState<WorkspaceSnapshot[]>([]);
    const [historyFuture, setHistoryFuture] = useState<WorkspaceSnapshot[]>([]);
    const transformSnapshotRef = useRef<WorkspaceSnapshot | null>(null);

    const [previewPieces, setPreviewPieces] = useState<WorkspacePiece[] | null>(
        null,
    );
    const [autoArrangeOptions, setAutoArrangeOptions] =
        useState<AutoArrangeOptions>({
            respectBoundaries: true,
            rotationRule: '90deg',
            respectGrainline: false,
        });

    const [libraryOpen, setLibraryOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);

    const canvasWidth = Math.max(
        120,
        Math.round(toSvgUnits(fabricConfig.length, fabricConfig.unit)),
    );
    const canvasHeight = Math.max(
        90,
        Math.round(toSvgUnits(fabricConfig.width, fabricConfig.unit)),
    );
    const edgeMarginSvg = Math.max(
        0,
        toSvgUnits(fabricConfig.edgeMargin, fabricConfig.unit),
    );
    const minSpacingSvg = Math.max(
        0,
        toSvgUnits(fabricConfig.minSpacing, fabricConfig.unit),
    );

    const markUnsaved = () => {
        setSaveStatus('unsaved');
        if (saveTimerRef.current) {
            window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
            setSaveStatus('saving');
            window.setTimeout(() => {
                setSaveStatus('saved');
            }, 450);
        }, 1200);
    };

    const triggerManualSave = () => {
        if (saveTimerRef.current) {
            window.clearTimeout(saveTimerRef.current);
        }
        setSaveStatus('saving');
        window.setTimeout(() => {
            setSaveStatus('saved');
        }, 450);
    };

    const commitSnapshot = (
        nextPieces: WorkspacePiece[],
        nextTray: TrayPieceItem[],
    ) => {
        setHistoryPast((prev) => [...prev.slice(-24), { pieces, trayItems }]);
        setHistoryFuture([]);
        setPieces(nextPieces);
        setTrayItems(nextTray);
        markUnsaved();
    };

    const handleBeginTransform = () => {
        transformSnapshotRef.current = { pieces, trayItems };
    };

    const handleEndTransform = () => {
        const before = transformSnapshotRef.current;
        transformSnapshotRef.current = null;
        if (!before) return;
        const changed =
            JSON.stringify(before.pieces) !== JSON.stringify(pieces);
        if (changed) {
            setHistoryPast((prev) => [...prev.slice(-24), before]);
            setHistoryFuture([]);
            markUnsaved();
        }
    };

    const handleUndo = () => {
        if (historyPast.length === 0) return;
        const previous = historyPast[historyPast.length - 1];
        setHistoryPast((prev) => prev.slice(0, -1));
        setHistoryFuture((prev) => [{ pieces, trayItems }, ...prev]);
        setPieces(previous.pieces);
        setTrayItems(previous.trayItems);
        setPreviewPieces(null);
        markUnsaved();
    };

    const handleRedo = () => {
        if (historyFuture.length === 0) return;
        const [next, ...rest] = historyFuture;
        setHistoryFuture(rest);
        setHistoryPast((prev) => [...prev, { pieces, trayItems }]);
        setPieces(next.pieces);
        setTrayItems(next.trayItems);
        setPreviewPieces(null);
        markUnsaved();
    };

    const conflicts = useMemo(
        () =>
            computeCanvasConflicts(
                previewPieces ?? pieces,
                canvasWidth,
                canvasHeight,
                edgeMarginSvg,
                minSpacingSvg,
            ),
        [
            previewPieces,
            pieces,
            canvasWidth,
            canvasHeight,
            edgeMarginSvg,
            minSpacingSvg,
        ],
    );

    const previewConflicts = useMemo(
        () =>
            previewPieces
                ? computeCanvasConflicts(
                      previewPieces,
                      canvasWidth,
                      canvasHeight,
                      edgeMarginSvg,
                      autoArrangeOptions.minSpacingOverride !== undefined
                          ? toSvgUnits(
                                autoArrangeOptions.minSpacingOverride,
                                fabricConfig.unit,
                            )
                          : minSpacingSvg,
                  )
                : null,
        [
            previewPieces,
            canvasWidth,
            canvasHeight,
            edgeMarginSvg,
            minSpacingSvg,
            autoArrangeOptions.minSpacingOverride,
            fabricConfig.unit,
        ],
    );

    const selectedPiece =
        pieces.find((item) => item.instanceId === selectedId) ?? null;

    const totalTrayCount = trayItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
    );

    const handleMovePiece = (id: string, x: number, y: number) => {
        setPieces((prev) =>
            prev.map((item) =>
                item.instanceId === id && !item.locked
                    ? { ...item, x, y }
                    : item,
            ),
        );
        markUnsaved();
    };

    const handleRotatePiece = (id: string, rotation: number) => {
        setPieces((prev) =>
            prev.map((item) =>
                item.instanceId === id && !item.locked
                    ? { ...item, rotation }
                    : item,
            ),
        );
        markUnsaved();
    };

    const handleToggleLock = (id: string) => {
        const nextPieces = pieces.map((item) =>
            item.instanceId === id ? { ...item, locked: !item.locked } : item,
        );
        commitSnapshot(nextPieces, trayItems);
    };

    const handleChangeAllowedRotation = (
        id: string,
        rule: RotationConstraint,
    ) => {
        const nextPieces = pieces.map((item) =>
            item.instanceId === id
                ? {
                      ...item,
                      allowedRotation: rule,
                      rotation: rule === 'locked' ? 0 : item.rotation,
                  }
                : item,
        );
        commitSnapshot(nextPieces, trayItems);
    };

    const handleDuplicatePiece = (id: string) => {
        const target = pieces.find((item) => item.instanceId === id);
        if (!target) return;
        const copy: WorkspacePiece = {
            ...target,
            instanceId: `${target.templateId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            x: Math.round(target.x + 24),
            y: Math.round(target.y + 24),
            locked: false,
        };
        commitSnapshot([...pieces, copy], trayItems);
        setSelectedId(copy.instanceId);
    };

    const handleRemovePiece = (id: string) => {
        const nextPieces = pieces.filter((item) => item.instanceId !== id);
        commitSnapshot(nextPieces, trayItems);
        if (selectedId === id) {
            setSelectedId(null);
        }
    };

    const handleMoveToTray = (id: string) => {
        const target = pieces.find((item) => item.instanceId === id);
        if (!target) return;
        const nextPieces = pieces.filter((item) => item.instanceId !== id);
        const existingIndex = trayItems.findIndex(
            (item) => item.template.id === target.templateId,
        );
        let nextTray: TrayPieceItem[];
        if (existingIndex >= 0) {
            nextTray = trayItems.map((item, idx) =>
                idx === existingIndex
                    ? { ...item, quantity: item.quantity + 1 }
                    : item,
            );
        } else {
            nextTray = [
                ...trayItems,
                {
                    trayId: `tray-${target.templateId}-${Date.now()}`,
                    template: {
                        id: target.templateId,
                        categoryId: target.categoryId,
                        categoryLabel: target.categoryLabel,
                        variantName: target.variantName,
                        name: target.name,
                        code: target.code,
                        width: target.width,
                        height: target.height,
                        path: target.path,
                        seamPath: target.seamPath,
                        grainLine: target.grainLine,
                        polygon: target.polygon,
                        tint: target.tint,
                    },
                    quantity: 1,
                },
            ];
        }
        commitSnapshot(nextPieces, nextTray);
        if (selectedId === id) {
            setSelectedId(null);
        }
    };

    const handlePlaceFromTray = (trayId: string) => {
        const trayItem = trayItems.find((item) => item.trayId === trayId);
        if (!trayItem) return;
        const margin = Math.max(12, Math.round(edgeMarginSvg));
        const newPiece = createWorkspacePiece(
            trayItem.template,
            Math.min(
                margin +
                    ((pieces.length * 36) % Math.max(60, canvasWidth - 200)),
                Math.max(
                    margin,
                    canvasWidth - trayItem.template.width - margin,
                ),
            ),
            Math.min(
                margin +
                    ((pieces.length * 24) % Math.max(60, canvasHeight - 200)),
                Math.max(
                    margin,
                    canvasHeight - trayItem.template.height - margin,
                ),
            ),
        );
        const nextTray = trayItems
            .map((item) =>
                item.trayId === trayId
                    ? { ...item, quantity: item.quantity - 1 }
                    : item,
            )
            .filter((item) => item.quantity > 0);
        commitSnapshot([...pieces, newPiece], nextTray);
        setSelectedId(newPiece.instanceId);
    };

    const handlePlaceAllFromTray = () => {
        if (trayItems.length === 0) return;
        const margin = Math.max(12, Math.round(edgeMarginSvg));
        const added: WorkspacePiece[] = [];
        let idx = pieces.length;
        for (const item of trayItems) {
            for (let q = 0; q < item.quantity; q++) {
                added.push(
                    createWorkspacePiece(
                        item.template,
                        margin + ((idx * 45) % Math.max(80, canvasWidth - 200)),
                        margin +
                            ((idx * 30) % Math.max(80, canvasHeight - 220)),
                    ),
                );
                idx += 1;
            }
        }
        commitSnapshot([...pieces, ...added], []);
        if (added.length > 0) {
            setSelectedId(added[added.length - 1].instanceId);
        }
    };

    const handleRemoveTrayItem = (trayId: string) => {
        const nextTray = trayItems.filter((item) => item.trayId !== trayId);
        commitSnapshot(pieces, nextTray);
    };

    const handleAddLibraryPieces = (
        templates: WorkspacePatternTemplate[],
        destination: 'canvas' | 'tray',
    ) => {
        if (templates.length === 0) return;

        if (destination === 'canvas') {
            const margin = Math.max(12, Math.round(edgeMarginSvg));
            const added = templates.map((tpl, idx) =>
                createWorkspacePiece(
                    tpl,
                    margin +
                        (((pieces.length + idx) * 48) %
                            Math.max(80, canvasWidth - 200)),
                    margin +
                        (((pieces.length + idx) * 28) %
                            Math.max(80, canvasHeight - 220)),
                ),
            );
            commitSnapshot([...pieces, ...added], trayItems);
            setSelectedId(added[added.length - 1].instanceId);
            return;
        }

        const nextTray = [...trayItems];
        for (const tpl of templates) {
            const idx = nextTray.findIndex((i) => i.template.id === tpl.id);
            if (idx >= 0) {
                nextTray[idx] = {
                    ...nextTray[idx],
                    quantity: nextTray[idx].quantity + 1,
                };
            } else {
                nextTray.push({
                    trayId: `tray-${tpl.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                    template: tpl,
                    quantity: 1,
                });
            }
        }
        commitSnapshot(pieces, nextTray);
    };

    const handleRunAutoArrange = () => {
        const overrideSvg =
            autoArrangeOptions.minSpacingOverride !== undefined
                ? toSvgUnits(
                      autoArrangeOptions.minSpacingOverride,
                      fabricConfig.unit,
                  )
                : undefined;

        const proposal = generateAutoArrangeProposal(
            pieces,
            canvasWidth,
            canvasHeight,
            edgeMarginSvg,
            minSpacingSvg,
            {
                ...autoArrangeOptions,
                minSpacingOverride: overrideSvg,
            },
        );
        setPreviewPieces(proposal);
    };

    const handleApplyPreview = () => {
        if (!previewPieces) return;
        commitSnapshot(previewPieces, trayItems);
        setPreviewPieces(null);
    };

    const handleCancelPreview = () => {
        setPreviewPieces(null);
    };

    return (
        <div className="flex min-h-screen flex-col bg-[#F3F1E9] text-[#252525] lg:h-screen lg:overflow-hidden">
            <ProjectToolbar
                projectName={fabricConfig.projectName}
                onRenameProject={(name) => {
                    setFabricConfig((prev) => ({ ...prev, projectName: name }));
                    markUnsaved();
                }}
                saveStatus={saveStatus}
                onTriggerSave={triggerManualSave}
                canUndo={historyPast.length > 0}
                canRedo={historyFuture.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                mode={mode}
                onChangeMode={(nextMode) => {
                    setMode(nextMode);
                    if (nextMode === 'manual') {
                        setPreviewPieces(null);
                    }
                }}
                onOpenLibrary={() => setLibraryOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenExport={() => setExportOpen(true)}
            />

            {/* Middle workspace area */}
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <CanvasToolbar
                    mode={mode}
                    activeTool={activeTool}
                    onSelectTool={setActiveTool}
                    selectedPiece={selectedPiece}
                    onDuplicateSelected={() =>
                        selectedPiece &&
                        handleDuplicatePiece(selectedPiece.instanceId)
                    }
                    onDeleteSelected={() =>
                        selectedPiece &&
                        handleRemovePiece(selectedPiece.instanceId)
                    }
                    onToggleLockSelected={() =>
                        selectedPiece &&
                        handleToggleLock(selectedPiece.instanceId)
                    }
                    onZoomIn={() =>
                        setZoom((z) =>
                            Math.min(2.4, Math.round((z + 0.15) * 100) / 100),
                        )
                    }
                    onZoomOut={() =>
                        setZoom((z) =>
                            Math.max(0.4, Math.round((z - 0.15) * 100) / 100),
                        )
                    }
                    onFitFabric={() => {
                        setZoom(1);
                        setPan({ x: 0, y: 0 });
                    }}
                    onResetView={() => {
                        setZoom(1);
                        setPan({ x: 0, y: 0 });
                    }}
                    showGrid={showGrid}
                    onToggleGrid={() => setShowGrid((g) => !g)}
                    snapToGrid={snapToGrid}
                    onToggleSnap={() => setSnapToGrid((s) => !s)}
                />

                <div className="flex min-h-[420px] min-w-0 flex-1 flex-col">
                    <FabricCanvas
                        fabricConfig={fabricConfig}
                        pieces={pieces}
                        previewPieces={previewPieces}
                        conflicts={conflicts}
                        selectedId={selectedId}
                        activeTool={activeTool}
                        zoom={zoom}
                        pan={pan}
                        showGrid={showGrid}
                        snapToGrid={snapToGrid}
                        onSelectPiece={setSelectedId}
                        onBeginTransform={handleBeginTransform}
                        onMovePiece={handleMovePiece}
                        onRotatePiece={handleRotatePiece}
                        onEndTransform={handleEndTransform}
                        onPanChange={setPan}
                        onZoomChange={setZoom}
                        onApplyPreview={handleApplyPreview}
                        onCancelPreview={handleCancelPreview}
                    />

                    <ConflictIndicator
                        conflicts={conflicts}
                        fabricConfig={fabricConfig}
                        placedCount={pieces.length}
                        trayCount={totalTrayCount}
                        zoom={zoom}
                    />
                </div>

                <ContextPanel
                    mode={mode}
                    fabricConfig={fabricConfig}
                    selectedPiece={selectedPiece}
                    placedCount={pieces.length}
                    trayCount={totalTrayCount}
                    conflicts={conflicts}
                    autoArrangeOptions={autoArrangeOptions}
                    onChangeAutoArrangeOptions={setAutoArrangeOptions}
                    hasPreview={Boolean(previewPieces)}
                    previewConflicts={previewConflicts}
                    onRunAutoArrange={handleRunAutoArrange}
                    onApplyPreview={handleApplyPreview}
                    onCancelPreview={handleCancelPreview}
                    onMovePiece={(id, x, y) => {
                        const before = { pieces, trayItems };
                        handleMovePiece(id, x, y);
                        setHistoryPast((prev) => [...prev.slice(-24), before]);
                    }}
                    onRotatePiece={(id, rot) => {
                        const before = { pieces, trayItems };
                        handleRotatePiece(id, rot);
                        setHistoryPast((prev) => [...prev.slice(-24), before]);
                    }}
                    onToggleLock={handleToggleLock}
                    onChangeAllowedRotation={handleChangeAllowedRotation}
                    onDuplicatePiece={handleDuplicatePiece}
                    onMoveToTray={handleMoveToTray}
                    onRemovePiece={handleRemovePiece}
                    onOpenSettings={() => setSettingsOpen(true)}
                />
            </div>

            <PatternTray
                items={trayItems}
                onPlaceOne={handlePlaceFromTray}
                onPlaceAll={handlePlaceAllFromTray}
                onRemoveTrayItem={handleRemoveTrayItem}
                onOpenLibrary={() => setLibraryOpen(true)}
            />

            <PatternLibraryDrawer
                open={libraryOpen}
                onClose={() => setLibraryOpen(false)}
                onAddPieces={handleAddLibraryPieces}
            />

            {settingsOpen && (
                <CanvasSettingsDialog
                    key={`${fabricConfig.unit}-${fabricConfig.width}-${fabricConfig.length}`}
                    open={settingsOpen}
                    config={fabricConfig}
                    onClose={() => setSettingsOpen(false)}
                    onSave={(next) => {
                        setFabricConfig(next);
                        markUnsaved();
                    }}
                />
            )}

            <ExportDialog
                open={exportOpen}
                fabricConfig={fabricConfig}
                placedCount={pieces.length}
                conflictCount={conflicts.totalConflictingPieces}
                onClose={() => setExportOpen(false)}
            />
        </div>
    );
}
