import { Link } from '@inertiajs/react';
import { useState } from 'react';
import type { SaveStatus, WorkspaceMode } from './types';

interface ProjectToolbarProps {
    projectName: string;
    onRenameProject: (name: string) => void;
    saveStatus: SaveStatus;
    onTriggerSave: () => void;
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    mode: WorkspaceMode;
    onChangeMode: (mode: WorkspaceMode) => void;
    onOpenLibrary: () => void;
    onOpenSettings: () => void;
    onOpenExport: () => void;
}

export function ProjectToolbar({
    projectName,
    onRenameProject,
    saveStatus,
    onTriggerSave,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    mode,
    onChangeMode,
    onOpenLibrary,
    onOpenSettings,
    onOpenExport,
}: ProjectToolbarProps) {
    const [editingName, setEditingName] = useState(false);
    const [draftName, setDraftName] = useState(projectName);

    const commitName = () => {
        const trimmed = draftName.trim();
        if (trimmed && trimmed !== projectName) {
            onRenameProject(trimmed);
        } else {
            setDraftName(projectName);
        }
        setEditingName(false);
    };

    const saveBadgeText =
        saveStatus === 'saving'
            ? 'Saving...'
            : saveStatus === 'unsaved'
              ? 'Unsaved changes'
              : 'Saved';

    return (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFDACF] bg-[#FAF8F2] px-4 py-2.5 sm:px-5">
            {/* Left: Back, Project Name, Save status */}
            <div className="flex min-w-0 flex-wrap items-center gap-3">
                <Link
                    href="/dashboard"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                >
                    <span aria-hidden="true">&larr;</span>
                    <span className="hidden sm:inline">Back to Projects</span>
                    <span className="sm:hidden">Projects</span>
                </Link>

                {editingName ? (
                    <input
                        type="text"
                        value={draftName}
                        autoFocus
                        onChange={(e) => setDraftName(e.target.value)}
                        onBlur={commitName}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitName();
                            if (e.key === 'Escape') {
                                setDraftName(projectName);
                                setEditingName(false);
                            }
                        }}
                        aria-label="Edit project name"
                        className="w-48 rounded-[2px] border border-[#DD3910] bg-white px-2.5 py-1 text-sm font-bold text-[#252525] focus:outline-none sm:w-60"
                    />
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            setDraftName(projectName);
                            setEditingName(true);
                        }}
                        title="Click to rename project"
                        className="group flex max-w-[210px] cursor-pointer items-center gap-1.5 truncate rounded-[2px] px-1.5 py-1 text-left text-sm font-bold text-[#252525] hover:bg-white sm:max-w-[280px]"
                    >
                        <span className="truncate">{projectName}</span>
                        <span className="text-[10px] font-medium text-[#6E6B64] opacity-0 transition-opacity group-hover:opacity-100">
                            Edit
                        </span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={onTriggerSave}
                    title="Simulated save state (UI only)"
                    className={`cursor-pointer rounded-[2px] border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        saveStatus === 'unsaved'
                            ? 'border-[#DD3910]/40 bg-[#FFF4F0] text-[#DD3910]'
                            : 'border-[#DFDACF] bg-white text-[#6E6B64]'
                    }`}
                >
                    {saveBadgeText}
                </button>
            </div>

            {/* Center: Mode Switch & Undo/Redo */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-[2px] border border-[#DFDACF] bg-white p-0.5">
                    <button
                        type="button"
                        onClick={onUndo}
                        disabled={!canUndo}
                        title="Undo"
                        aria-label="Undo"
                        className="cursor-pointer rounded-[2px] px-2.5 py-1 text-xs font-semibold text-[#252525] hover:bg-[#FAF8F2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Undo
                    </button>
                    <span className="h-3.5 w-px bg-[#DFDACF]" />
                    <button
                        type="button"
                        onClick={onRedo}
                        disabled={!canRedo}
                        title="Redo"
                        aria-label="Redo"
                        className="cursor-pointer rounded-[2px] px-2.5 py-1 text-xs font-semibold text-[#252525] hover:bg-[#FAF8F2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Redo
                    </button>
                </div>

                <div
                    role="group"
                    aria-label="Working mode"
                    className="inline-grid grid-cols-2 rounded-[2px] border border-[#DFDACF] bg-white p-0.5"
                >
                    <button
                        type="button"
                        onClick={() => onChangeMode('manual')}
                        aria-pressed={mode === 'manual'}
                        className={`cursor-pointer rounded-[2px] px-3 py-1 text-xs font-semibold transition-colors ${
                            mode === 'manual'
                                ? 'bg-[#252525] text-white'
                                : 'text-[#6E6B64] hover:text-[#252525]'
                        }`}
                    >
                        Manual
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangeMode('ai')}
                        aria-pressed={mode === 'ai'}
                        className={`cursor-pointer rounded-[2px] px-3 py-1 text-xs font-semibold transition-colors ${
                            mode === 'ai'
                                ? 'bg-[#DD3910] text-white'
                                : 'text-[#6E6B64] hover:text-[#252525]'
                        }`}
                    >
                        AI Assist
                    </button>
                </div>
            </div>

            {/* Right: Library, Canvas Settings, Export */}
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                >
                    + Pattern Library
                </button>
                <button
                    type="button"
                    onClick={onOpenSettings}
                    className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]/50"
                >
                    Canvas Settings
                </button>
                <button
                    type="button"
                    onClick={onOpenExport}
                    className="cursor-pointer rounded-[2px] bg-[#DD3910] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                >
                    Export
                </button>
            </div>
        </header>
    );
}
