import { ProjectCard } from './ProjectCard';
import type { MockProject } from './types';

interface RecentProjectsProps {
    projects: MockProject[];
    totalCount: number;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    onOpenProject: (project: MockProject) => void;
    onRenameProject: (project: MockProject) => void;
    onDeleteProject: (project: MockProject) => void;
    onViewAll: () => void;
    onRestoreDefaults: () => void;
    showViewAll?: boolean;
    title?: string;
    subtitle?: string;
}

export function RecentProjects({
    projects,
    totalCount,
    searchQuery,
    onSearchChange,
    onOpenProject,
    onRenameProject,
    onDeleteProject,
    onViewAll,
    onRestoreDefaults,
    showViewAll = true,
    title = 'Your Workspace',
    subtitle = 'Pick up where you left off.',
}: RecentProjectsProps) {
    return (
        <section aria-labelledby="workspace-projects-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2
                            id="workspace-projects-heading"
                            className="font-sans text-2xl font-bold tracking-tight text-[#252525]"
                        >
                            {title}
                        </h2>
                        <span className="rounded-[2px] border border-[#DFDACF] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#6E6B64] tabular-nums">
                            {totalCount}{' '}
                            {totalCount === 1 ? 'project' : 'projects'}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-[#6E6B64]">{subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search projects..."
                            aria-label="Search workspace projects"
                            className="w-48 rounded-[2px] border border-[#DFDACF] bg-white px-3 py-1.5 text-xs text-[#252525] placeholder:text-[#6E6B64]/70 focus:border-[#DD3910] focus:outline-none sm:w-52"
                        />
                    </div>

                    {showViewAll && (
                        <button
                            type="button"
                            onClick={onViewAll}
                            className="cursor-pointer text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                        >
                            View all projects &rarr;
                        </button>
                    )}
                </div>
            </div>

            {projects.length > 0 ? (
                <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {projects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            onOpen={onOpenProject}
                            onRename={onRenameProject}
                            onDelete={onDeleteProject}
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-6 rounded-[4px] border border-dashed border-[#C9C2B2] bg-[#FAF8F2] px-6 py-12 text-center">
                    <p className="font-sans text-sm font-semibold text-[#252525]">
                        {searchQuery.trim()
                            ? `No projects match "${searchQuery.trim()}".`
                            : 'No projects in your workspace yet.'}
                    </p>
                    <p className="mt-1 text-xs text-[#6E6B64]">
                        {searchQuery.trim()
                            ? 'Try a different project title or clear your search filter.'
                            : 'Start a new nesting layout or restore the sample studio projects.'}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        {searchQuery.trim() ? (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#DD3910]"
                            >
                                Clear Search
                            </button>
                        ) : (
                            <>
                                <a
                                    href="/workspace"
                                    className="rounded-[2px] bg-[#DD3910] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                                >
                                    Start New Nesting
                                </a>
                                <button
                                    type="button"
                                    onClick={onRestoreDefaults}
                                    className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#252525]/40"
                                >
                                    Restore Sample Projects
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
