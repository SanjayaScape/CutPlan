import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import type { MockProject, PatternCategoryId } from './types';

interface ProjectPreviewModalProps {
    project: MockProject | null;
    onClose: () => void;
}

export function ProjectPreviewModal({
    project,
    onClose,
}: ProjectPreviewModalProps) {
    if (!project) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-preview-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <div className="w-full max-w-lg rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                            Workspace Preview
                        </p>
                        <h3
                            id="project-preview-title"
                            className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                        >
                            {project.name}
                        </h3>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close project preview"
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-2.5 py-1 text-xs font-semibold text-[#6E6B64] hover:text-[#252525]"
                    >
                        Close
                    </button>
                </div>

                <div className="mt-5 space-y-4 rounded-[2px] border border-[#DFDACF] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6B64]">
                        <span>{project.fabricSpec}</span>
                        <span className="font-semibold text-[#252525]">
                            {project.status}
                        </span>
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold tracking-wider text-[#6E6B64] uppercase">
                            Included Pattern Pieces ({project.pieceCount})
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {project.pieceLabels.map((label) => (
                                <span
                                    key={label}
                                    className="rounded-[2px] border border-[#DFDACF] bg-[#FAF8F2] px-2.5 py-1 text-xs font-medium text-[#252525]"
                                >
                                    {label}
                                </span>
                            ))}
                        </div>
                    </div>

                    <p className="border-t border-[#EFECE3] pt-3 text-xs leading-relaxed text-[#6E6B64]">
                        Dedicated project workspace persistence is not connected
                        yet. You can preview pattern placement in the CutPlan
                        nesting simulator.
                    </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#252525]/40"
                    >
                        Back to Dashboard
                    </button>
                    <a
                        href={`/workspace?preset=${project.category}&name=${encodeURIComponent(project.name)}&direct=1`}
                        className="rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        Open Workspace &rarr;
                    </a>
                </div>
            </div>
        </div>
    );
}

interface RenameProjectModalProps {
    project: MockProject | null;
    onClose: () => void;
    onConfirm: (projectId: string, nextName: string) => void;
}

export function RenameProjectModal({
    project,
    onClose,
    onConfirm,
}: RenameProjectModalProps) {
    const [name, setName] = useState(project?.name ?? '');
    const [error, setError] = useState('');

    if (!project) {
        return null;
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) {
            setError('Project name cannot be empty.');
            return;
        }
        onConfirm(project.id, trimmed);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-project-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6"
            >
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Rename Project
                </p>
                <h3
                    id="rename-project-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    Update Title
                </h3>

                <div className="mt-4 space-y-1.5">
                    <label
                        htmlFor="rename-project-input"
                        className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                    >
                        Project Name
                    </label>
                    <input
                        id="rename-project-input"
                        type="text"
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
                        Save Name
                    </button>
                </div>
            </form>
        </div>
    );
}

interface CreateProjectModalProps {
    open: boolean;
    onClose: () => void;
    onCreate: (
        name: string,
        category: PatternCategoryId,
        fabric: string,
    ) => void;
}

export function CreateProjectModal({
    open,
    onClose,
    onCreate,
}: CreateProjectModalProps) {
    const [name, setName] = useState('');
    const [category, setCategory] = useState<PatternCategoryId>('shirts');
    const [fabric, setFabric] = useState('150 × 220 cm · Cotton Poplin');
    const [error, setError] = useState('');

    if (!open) {
        return null;
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) {
            setError('Please enter a project name.');
            return;
        }
        onCreate(
            trimmed,
            category,
            fabric.trim() || '150 × 200 cm · Standard Roll',
        );
        setName('');
        setError('');
        onClose();
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6"
            >
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    New Mock Project
                </p>
                <h3
                    id="create-project-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    Create Cutting Plan
                </h3>

                <div className="mt-4 space-y-4">
                    <div className="space-y-1.5">
                        <label
                            htmlFor="new-project-name"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Project Name
                        </label>
                        <input
                            id="new-project-name"
                            type="text"
                            placeholder="e.g. Linen Overshirt"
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
                            htmlFor="new-project-category"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Garment Category
                        </label>
                        <select
                            id="new-project-category"
                            value={category}
                            onChange={(e) =>
                                setCategory(e.target.value as PatternCategoryId)
                            }
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                        >
                            <option value="shirts">Shirts</option>
                            <option value="trousers">Trousers</option>
                            <option value="hoodies">Hoodies</option>
                            <option value="jackets">Jackets</option>
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="new-project-fabric"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Fabric Roll Specification
                        </label>
                        <input
                            id="new-project-fabric"
                            type="text"
                            value={fabric}
                            onChange={(e) => setFabric(e.target.value)}
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none"
                        />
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
                        Add to Workspace
                    </button>
                </div>
            </form>
        </div>
    );
}

interface SignOutConfirmModalProps {
    open: boolean;
    onCancel: () => void;
}

export function SignOutConfirmModal({
    open,
    onCancel,
}: SignOutConfirmModalProps) {
    if (!open) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <div className="w-full max-w-sm rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Session
                </p>
                <h3
                    id="signout-dialog-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    Sign Out?
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6B64]">
                    Return to the CutPlan Sign In page? Any mock edits in this
                    frontend preview will reset on reload.
                </p>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                    >
                        Stay Here
                    </button>
                    <button
                        type="button"
                        onClick={() => router.visit('/login')}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B]"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}
