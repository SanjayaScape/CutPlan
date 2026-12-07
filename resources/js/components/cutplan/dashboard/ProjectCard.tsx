import { useEffect, useRef, useState } from 'react';
import type { MockProject } from './types';

interface ProjectCardProps {
    project: MockProject;
    onOpen: (project: MockProject) => void;
    onRename: (project: MockProject) => void;
    onDelete: (project: MockProject) => void;
    onTogglePin: (project: MockProject) => void;
}

export function ProjectCard({
    project,
    onOpen,
    onRename,
    onDelete,
    onTogglePin,
}: ProjectCardProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!menuOpen) {
            return;
        }
        const handleOutside = (event: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [menuOpen]);

    const statusBadgeClass =
        project.status === 'Ready to Cut'
            ? 'border-[#DD3910]/30 bg-[#FFF4F0] text-[#DD3910]'
            : project.status === 'In Progress'
              ? 'border-[#252525]/20 bg-[#FAF8F2] text-[#252525]'
              : 'border-[#DFDACF] bg-[#F3F1E9] text-[#6E6B64]';

    return (
        <article className="group flex flex-col justify-between rounded-[4px] border border-[#DFDACF] bg-white transition-colors hover:border-[#C5BEB0]">
            {/* Technical pattern layout thumbnail */}
            <button
                type="button"
                onClick={() => onOpen(project)}
                className="relative block w-full cursor-pointer overflow-hidden border-b border-[#EFECE3] bg-[#FAF8F2] px-5 py-6 text-left focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none focus-visible:ring-inset"
                aria-label={`Open ${project.name}`}
            >
                <div
                    className="pointer-events-none absolute inset-0 opacity-45"
                    aria-hidden="true"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #E7E2D6 1px, transparent 1px), linear-gradient(to bottom, #E7E2D6 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                    }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.12em] text-[#6E6B64] uppercase">
                        {project.categoryLabel} &middot; {project.pieceCount}{' '}
                        pieces
                    </span>
                    <div className="flex items-center gap-1.5">
                        {project.pinned && (
                            <span className="rounded-[2px] border border-[#DD3910]/35 bg-[#FFF4F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#DD3910]">
                                Pinned
                            </span>
                        )}
                        <span
                            className={`rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}
                        >
                            {project.status}
                        </span>
                    </div>
                </div>

                <div className="relative z-10 mt-4 flex h-24 items-center justify-center gap-4">
                    {project.previewPaths.slice(0, 3).map((pathData, idx) => (
                        <div
                            key={idx}
                            className="flex h-20 w-16 items-center justify-center rounded-[2px] border border-[#DFDACF] bg-white/95 p-2 transition-transform duration-200 group-hover:-translate-y-0.5"
                        >
                            <svg
                                viewBox="0 0 44 44"
                                fill="none"
                                className="h-full w-full"
                                aria-hidden="true"
                            >
                                <path
                                    d={pathData}
                                    fill={idx === 0 ? '#FFF4F0' : '#F3F1E9'}
                                    stroke={idx === 0 ? '#DD3910' : '#252525'}
                                    strokeWidth={1.5}
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    ))}
                </div>
            </button>

            {/* Card details & actions */}
            <div className="flex flex-1 flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="truncate font-sans text-base font-bold text-[#252525]">
                            <button
                                type="button"
                                onClick={() => onOpen(project)}
                                className="cursor-pointer text-left hover:text-[#DD3910] focus-visible:underline focus-visible:outline-none"
                            >
                                {project.name}
                            </button>
                        </h3>
                        <p className="mt-1 truncate text-xs text-[#6E6B64]">
                            {project.fabricSpec}
                        </p>
                        <p className="mt-1 text-[11px] text-[#6E6B64]/85">
                            {project.lastEdited}
                        </p>
                    </div>

                    <div className="relative shrink-0" ref={menuRef}>
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            aria-expanded={menuOpen}
                            aria-label={`Project options for ${project.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] text-[#6E6B64] transition-colors hover:bg-[#FAF8F2] hover:text-[#252525]"
                        >
                            <svg
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                className="h-4 w-4"
                                aria-hidden="true"
                            >
                                <circle cx="3" cy="8" r="1.3" />
                                <circle cx="8" cy="8" r="1.3" />
                                <circle cx="13" cy="8" r="1.3" />
                            </svg>
                        </button>

                        {menuOpen && (
                            <div
                                role="menu"
                                className="absolute right-0 z-20 mt-1 w-36 rounded-[2px] border border-[#DFDACF] bg-white py-1 shadow-sm"
                            >
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onTogglePin(project);
                                    }}
                                    className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                                >
                                    {project.pinned ? 'Unpin' : 'Pin Project'}
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onRename(project);
                                    }}
                                    className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                                >
                                    Rename
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onDelete(project);
                                    }}
                                    className="block w-full cursor-pointer px-3 py-1.5 text-left text-xs font-medium text-[#DD3910] hover:bg-[#FFF4F0]"
                                >
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFECE3] pt-4">
                    <button
                        type="button"
                        onClick={() => onOpen(project)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C]"
                    >
                        <span>Continue Working</span>
                        <span aria-hidden="true">&rarr;</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onTogglePin(project)}
                        aria-pressed={Boolean(project.pinned)}
                        aria-label={
                            project.pinned
                                ? `Unpin ${project.name}`
                                : `Pin ${project.name}`
                        }
                        className={`cursor-pointer rounded-[2px] border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            project.pinned
                                ? 'border-[#DD3910]/40 bg-[#FFF4F0] text-[#DD3910]'
                                : 'border-[#DFDACF] bg-[#FAF8F2] text-[#6E6B64] hover:border-[#252525]/30 hover:text-[#252525]'
                        }`}
                    >
                        {project.pinned ? 'Pinned' : 'Pin'}
                    </button>
                </div>
            </div>
        </article>
    );
}
