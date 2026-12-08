import { router, useForm } from '@inertiajs/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type {
    DashboardProject,
    PatternCategoryId,
    PatternCategoryItem,
} from './types';

interface ProjectPreviewModalProps {
    project: DashboardProject | null;
    onClose: () => void;
}

function formatIsoDate(iso?: string | null): string | null {
    if (!iso) {
        return null;
    }
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    return parsed.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

export function ProjectPreviewModal({
    project,
    onClose,
}: ProjectPreviewModalProps) {
    if (!project) {
        return null;
    }

    const createdLabel = formatIsoDate(project.createdAt);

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

                    {project.description && (
                        <p className="text-xs leading-relaxed text-[#6E6B64]">
                            {project.description}
                        </p>
                    )}

                    {project.pieceLabels.length > 0 && (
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
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE3] pt-3 text-xs text-[#6E6B64]">
                        <span>
                            {createdLabel
                                ? `Created ${createdLabel}`
                                : project.lastEdited}
                        </span>
                        {typeof project.utilizationPercentage === 'number' && (
                            <span className="font-semibold text-[#DD3910]">
                                Utilization: {project.utilizationPercentage}%
                            </span>
                        )}
                    </div>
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
                        href={`/workspace?project=${project.numericId ?? project.id}&preset=${project.category}&name=${encodeURIComponent(project.name)}&direct=1`}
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
    project: DashboardProject | null;
    onClose: () => void;
}

export function RenameProjectModal({
    project,
    onClose,
}: RenameProjectModalProps) {
    const [clientError, setClientError] = useState('');
    const form = useForm({
        name: project?.name ?? '',
    });

    if (!project) {
        return null;
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }
        const trimmed = form.data.name.trim();
        if (!trimmed) {
            setClientError('Project name cannot be empty.');
            return;
        }
        setClientError('');
        form.patch(`/dashboard/projects/${project.id}`, {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    const errorMessage = clientError || form.errors.name;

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
                        value={form.data.name}
                        disabled={form.processing}
                        onChange={(e) => {
                            form.setData('name', e.target.value);
                            if (clientError || form.errors.name) {
                                setClientError('');
                                form.clearErrors('name');
                            }
                        }}
                        className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                    />
                    {errorMessage && (
                        <p className="text-xs font-medium text-[#DD3910]">
                            {errorMessage}
                        </p>
                    )}
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B] disabled:opacity-60"
                    >
                        {form.processing ? 'Saving...' : 'Save Name'}
                    </button>
                </div>
            </form>
        </div>
    );
}

interface CreateProjectModalProps {
    open: boolean;
    onClose: () => void;
}

export function CreateProjectModal({ open, onClose }: CreateProjectModalProps) {
    const [clientError, setClientError] = useState('');
    const form = useForm({
        name: '',
        category: 'shirts' as PatternCategoryId,
        fabric: '150 × 220 cm · Cotton Poplin',
    });

    if (!open) {
        return null;
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }
        const trimmed = form.data.name.trim();
        if (!trimmed) {
            setClientError('Please enter a project name.');
            return;
        }
        setClientError('');
        form.post('/dashboard/projects', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('name');
                onClose();
            },
        });
    };

    const errorMessage = clientError || form.errors.name;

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
                    New Project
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
                            value={form.data.name}
                            disabled={form.processing}
                            onChange={(e) => {
                                form.setData('name', e.target.value);
                                if (clientError || form.errors.name) {
                                    setClientError('');
                                    form.clearErrors('name');
                                }
                            }}
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                        />
                        {errorMessage && (
                            <p className="text-xs font-medium text-[#DD3910]">
                                {errorMessage}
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
                            value={form.data.category}
                            disabled={form.processing}
                            onChange={(e) =>
                                form.setData(
                                    'category',
                                    e.target.value as PatternCategoryId,
                                )
                            }
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                        >
                            <option value="shirts">Shirts</option>
                            <option value="trousers">Trousers</option>
                            <option value="hoodies">Hoodies</option>
                            <option value="jackets">Jackets</option>
                            <option value="custom">Custom</option>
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
                            value={form.data.fabric}
                            disabled={form.processing}
                            onChange={(e) =>
                                form.setData('fabric', e.target.value)
                            }
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                        />
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B] disabled:opacity-60"
                    >
                        {form.processing ? 'Saving...' : 'Add to Workspace'}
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
                    Sign out of your CutPlan account and revoke this browser
                    session?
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
                        onClick={() => router.post('/logout')}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B]"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}

interface AddPatternModalProps {
    open: boolean;
    onClose: () => void;
}

interface EditPatternModalProps {
    pattern: PatternCategoryItem | null;
    onClose: () => void;
}

interface PatternFormModalProps {
    open: boolean;
    mode: 'create' | 'edit';
    initialPattern?: PatternCategoryItem | null;
    onClose: () => void;
}

function PatternFormModal({
    open,
    mode,
    initialPattern,
    onClose,
}: PatternFormModalProps) {
    const [previewUrl, setPreviewUrl] = useState<string | undefined>(
        initialPattern?.customImageUrl,
    );
    const [clientError, setClientError] = useState('');
    const form = useForm<{
        name: string;
        category: PatternCategoryId;
        subtitle: string;
        piece_count: number;
        preview_file: File | null;
    }>({
        name: initialPattern?.name ?? '',
        category: initialPattern?.category ?? 'custom',
        subtitle: initialPattern?.subtitle ?? '',
        piece_count: initialPattern?.pieceCount ?? 4,
        preview_file: null,
    });

    if (!open) {
        return null;
    }

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        form.setData('preview_file', file);
        if (!file) {
            setPreviewUrl(initialPattern?.customImageUrl);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setPreviewUrl(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (form.processing) {
            return;
        }
        const trimmedName = form.data.name.trim();
        if (!trimmedName) {
            setClientError('Please enter a pattern name.');
            return;
        }
        setClientError('');

        if (mode === 'edit' && initialPattern?.numericId) {
            form.transform((data) => ({
                ...data,
                _method: 'patch',
            }));
            form.post(`/dashboard/patterns/${initialPattern.numericId}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
            return;
        }

        form.post('/dashboard/patterns', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setPreviewUrl(undefined);
                onClose();
            },
        });
    };

    const errorMessage =
        clientError || form.errors.name || form.errors.preview_file;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pattern-form-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md rounded-[4px] border border-[#DFDACF] bg-[#F3F1E9] p-6"
            >
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                    Pattern Library
                </p>
                <h3
                    id="pattern-form-title"
                    className="mt-1 font-display text-3xl font-normal tracking-[0.02em] text-[#252525] uppercase"
                >
                    {mode === 'edit' ? 'Edit Pattern' : 'Add New Pattern'}
                </h3>

                <div className="mt-4 space-y-4">
                    <div className="space-y-1.5">
                        <label
                            htmlFor="new-pattern-name"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Pattern Name
                        </label>
                        <input
                            id="new-pattern-name"
                            type="text"
                            placeholder="e.g. Kimono Wrap Top"
                            value={form.data.name}
                            disabled={form.processing}
                            onChange={(e) => {
                                form.setData('name', e.target.value);
                                if (errorMessage) {
                                    setClientError('');
                                    form.clearErrors();
                                }
                            }}
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                        />
                        {errorMessage && (
                            <p className="text-xs font-medium text-[#DD3910]">
                                {errorMessage}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="new-pattern-category"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Category
                            </label>
                            <select
                                id="new-pattern-category"
                                value={form.data.category}
                                disabled={form.processing}
                                onChange={(e) =>
                                    form.setData(
                                        'category',
                                        e.target.value as PatternCategoryId,
                                    )
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                            >
                                <option value="custom">Custom</option>
                                <option value="shirts">Shirts</option>
                                <option value="trousers">Trousers</option>
                                <option value="hoodies">Hoodies</option>
                                <option value="jackets">Jackets</option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="new-pattern-pieces"
                                className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                            >
                                Base Pieces
                            </label>
                            <input
                                id="new-pattern-pieces"
                                type="number"
                                min={1}
                                max={30}
                                value={form.data.piece_count}
                                disabled={form.processing}
                                onChange={(e) =>
                                    form.setData(
                                        'piece_count',
                                        Math.max(
                                            1,
                                            Number.parseInt(
                                                e.target.value,
                                                10,
                                            ) || 1,
                                        ),
                                    )
                                }
                                className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="new-pattern-subtitle"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Description
                        </label>
                        <input
                            id="new-pattern-subtitle"
                            type="text"
                            placeholder="e.g. Relaxed sleeve block with tie belt"
                            value={form.data.subtitle}
                            disabled={form.processing}
                            onChange={(e) =>
                                form.setData('subtitle', e.target.value)
                            }
                            className="w-full rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-2 text-sm text-[#252525] focus:border-[#DD3910] focus:outline-none disabled:opacity-60"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="new-pattern-file"
                            className="block text-xs font-semibold tracking-wide text-[#252525] uppercase"
                        >
                            Pattern Preview Image / SVG (Optional)
                        </label>
                        <input
                            id="new-pattern-file"
                            type="file"
                            accept="image/*,.svg"
                            disabled={form.processing}
                            onChange={handleFileChange}
                            className="block w-full cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3 py-2 text-xs text-[#6E6B64] file:mr-3 file:cursor-pointer file:rounded-[2px] file:border-0 file:bg-[#EFECE3] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#252525]"
                        />
                        {previewUrl && (
                            <div className="mt-2 flex items-center gap-3 rounded-[2px] border border-[#DFDACF] bg-white p-2">
                                <img
                                    src={previewUrl}
                                    alt="Pattern preview"
                                    className="h-10 w-10 rounded-[2px] object-contain"
                                />
                                <span className="text-xs text-[#6E6B64]">
                                    Preview image loaded
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer rounded-[2px] bg-[#DD3910] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B82D0B] disabled:opacity-60"
                    >
                        {form.processing
                            ? 'Saving...'
                            : mode === 'edit'
                              ? 'Save Changes'
                              : 'Add Pattern'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export function AddPatternModal({ open, onClose }: AddPatternModalProps) {
    return <PatternFormModal open={open} mode="create" onClose={onClose} />;
}

export function EditPatternModal({ pattern, onClose }: EditPatternModalProps) {
    if (!pattern) {
        return null;
    }

    return (
        <PatternFormModal
            open
            mode="edit"
            initialPattern={pattern}
            onClose={onClose}
        />
    );
}
