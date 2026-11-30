import type { ReactNode } from 'react';
import type { CanvasTool, WorkspaceMode, WorkspacePiece } from './types';

interface CanvasToolbarProps {
    mode: WorkspaceMode;
    activeTool: CanvasTool;
    onSelectTool: (tool: CanvasTool) => void;
    selectedPiece: WorkspacePiece | null;
    onDuplicateSelected: () => void;
    onDeleteSelected: () => void;
    onToggleLockSelected: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitFabric: () => void;
    onResetView: () => void;
    showGrid: boolean;
    onToggleGrid: () => void;
    snapToGrid: boolean;
    onToggleSnap: () => void;
}

interface ToolButtonProps {
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: ReactNode;
}

function ToolButton({
    label,
    active = false,
    disabled = false,
    onClick,
    children,
}: ToolButtonProps) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                active
                    ? 'border-[#DD3910] bg-[#DD3910] text-white'
                    : 'border-transparent bg-transparent text-[#252525] hover:border-[#DFDACF] hover:bg-white'
            }`}
        >
            {children}
        </button>
    );
}

export function CanvasToolbar({
    mode,
    activeTool,
    onSelectTool,
    selectedPiece,
    onDuplicateSelected,
    onDeleteSelected,
    onToggleLockSelected,
    onZoomIn,
    onZoomOut,
    onFitFabric,
    onResetView,
    showGrid,
    onToggleGrid,
    snapToGrid,
    onToggleSnap,
}: CanvasToolbarProps) {
    const manualToolsDisabled = mode === 'ai';

    return (
        <aside
            aria-label="Canvas toolbar"
            className="flex flex-row items-center gap-1.5 overflow-x-auto border-b border-[#DFDACF] bg-[#FAF8F2] px-3 py-2 lg:w-14 lg:shrink-0 lg:flex-col lg:overflow-x-visible lg:border-r lg:border-b-0 lg:px-2 lg:py-3"
        >
            {/* Primary pointer tools */}
            <ToolButton
                label="Select Tool"
                active={activeTool === 'select'}
                disabled={manualToolsDisabled}
                onClick={() => onSelectTool('select')}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M5 3.5L15 10.5L10.2 11.4L8.2 16L5 3.5Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label="Move Tool"
                active={activeTool === 'move'}
                disabled={manualToolsDisabled}
                onClick={() => onSelectTool('move')}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M10 3V17M3 10H17M10 3L8 5M10 3L12 5M10 17L8 15M10 17L12 15M3 10L5 8M3 10L5 12M17 10L15 8M17 10L15 12"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label="Rotate Tool"
                active={activeTool === 'rotate'}
                disabled={manualToolsDisabled}
                onClick={() => onSelectTool('rotate')}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M15.5 7.5A6 6 0 1 0 16 12M15.5 4V7.5H12"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label="Pan Canvas"
                active={activeTool === 'pan'}
                onClick={() => onSelectTool('pan')}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M7 10V5.5A1 1 0 0 1 9 5.5V9M9 9V4.5A1 1 0 0 1 11 4.5V9M11 9V5.5A1 1 0 0 1 13 5.5V10.5M13 10.5V8A1 1 0 0 1 15 8V12.5C15 15 13 17 10.5 17C8 17 6.5 15.3 5.7 13.5L4.4 10.7A1 1 0 0 1 6.2 9.8L7 11"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </ToolButton>

            <div className="mx-1 h-5 w-px shrink-0 bg-[#DFDACF] lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

            {/* Piece actions */}
            <ToolButton
                label="Duplicate Selected Pattern"
                disabled={!selectedPiece || manualToolsDisabled}
                onClick={onDuplicateSelected}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <rect
                        x="7"
                        y="7"
                        width="9"
                        height="9"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <path
                        d="M13 7V4H4V13H7"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label={
                    selectedPiece?.locked
                        ? 'Unlock Selected Pattern'
                        : 'Lock Selected Pattern'
                }
                active={Boolean(selectedPiece?.locked)}
                disabled={!selectedPiece || manualToolsDisabled}
                onClick={onToggleLockSelected}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <rect
                        x="4.5"
                        y="9"
                        width="11"
                        height="7.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <path
                        d={
                            selectedPiece?.locked
                                ? 'M7 9V6.5A3 3 0 0 1 13 6.5V9'
                                : 'M7 9V6.5A3 3 0 0 1 12.8 5.5'
                        }
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label="Delete Selected Pattern"
                disabled={!selectedPiece || manualToolsDisabled}
                onClick={onDeleteSelected}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M4.5 6H15.5M8 6V4H12V6M6.5 6L7.2 16H12.8L13.5 6"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                    />
                </svg>
            </ToolButton>

            <div className="mx-1 h-5 w-px shrink-0 bg-[#DFDACF] lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

            {/* View controls */}
            <ToolButton label="Zoom In" onClick={onZoomIn}>
                <span className="text-sm font-bold">+</span>
            </ToolButton>
            <ToolButton label="Zoom Out" onClick={onZoomOut}>
                <span className="text-sm font-bold">&minus;</span>
            </ToolButton>
            <ToolButton label="Fit Fabric" onClick={onFitFabric}>
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M3.5 7V3.5H7M13 3.5H16.5V7M16.5 13V16.5H13M7 16.5H3.5V13"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                </svg>
            </ToolButton>
            <ToolButton label="Reset View" onClick={onResetView}>
                <span className="text-[10px] font-bold">1:1</span>
            </ToolButton>

            <div className="mx-1 h-5 w-px shrink-0 bg-[#DFDACF] lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

            {/* Grid & Snap */}
            <ToolButton
                label={showGrid ? 'Grid On' : 'Grid Off'}
                active={showGrid}
                onClick={onToggleGrid}
            >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path
                        d="M3.5 7.5H16.5M3.5 12.5H16.5M7.5 3.5V16.5M12.5 3.5V16.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                    />
                </svg>
            </ToolButton>

            <ToolButton
                label={snapToGrid ? 'Snap to Grid On' : 'Snap to Grid Off'}
                active={snapToGrid}
                onClick={onToggleSnap}
            >
                <span className="text-[9px] font-bold tracking-tight uppercase">
                    Snap
                </span>
            </ToolButton>
        </aside>
    );
}
