import { ProjectCard } from './ProjectCard';
import type { MockProject, ProjectFilterId } from './types';

interface RecentProjectsProps {
    pinnedProjects: MockProject[];
    recentProjects: MockProject[];
    totalRecentCount: number;
    totalCount: number;
    showAllProjects: boolean;
    onToggleShowAll: () => void;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    activeFilter: ProjectFilterId;
    onFilterChange: (filter: ProjectFilterId) => void;
    onOpenProject: (project: MockProject) => void;
    onRenameProject: (project: MockProject) => void;
    onDeleteProject: (project: MockProject) => void;
    onTogglePin: (project: MockProject) => void;
    onCreateProject: () => void;
    onRestoreDefaults: () => void;
}

const PROJECT_FILTERS: Array<{ id: ProjectFilterId; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'In Progress', label: 'In Progress' },
    { id: 'Draft', label: 'Draft' },
    { id: 'Ready to Cut', label: 'Ready to Cut' },
];

export function RecentProjects({
    pinnedProjects,
    recentProjects,
    totalRecentCount,
    totalCount,
    showAllProjects,
    onToggleShowAll,
    searchQuery,
    onSearchChange,
    activeFilter,
    onFilterChange,
    onOpenProject,
    onRenameProject,
    onDeleteProject,
    onTogglePin,
    onCreateProject,
    onRestoreDefaults,
}: RecentProjectsProps) {
    const hasAnyVisible =
        pinnedProjects.length > 0 ||
        (activeFilter !== 'pinned' && recentProjects.length > 0);

    return (
        <section aria-labelledby="workspace-projects-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2
                            id="workspace-projects-heading"
                            className="font-sans text-2xl font-bold tracking-tight text-[#252525]"
                        >
                            My Projects
                        </h2>
                        <span className="rounded-[2px] border border-[#DFDACF] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#6E6B64] tabular-nums">
                            {totalCount}{' '}
                            {totalCount === 1 ? 'project' : 'projects'}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-[#6E6B64]">
                        Quick access to pinned cutting plans and your most
                        recently opened or edited projects.
                    </p>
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

                    <button
                        type="button"
                        onClick={onCreateProject}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[2px] bg-[#DD3910] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                    >
                        + New Project
                    </button>
                </div>
            </div>

            <div
                role="tablist"
                aria-label="Filter projects"
                className="mt-4 flex flex-wrap items-center gap-2"
            >
                {PROJECT_FILTERS.map((filter) => (
                    <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === filter.id}
                        onClick={() => onFilterChange(filter.id)}
                        className={`cursor-pointer rounded-[2px] border px-3 py-1 text-xs font-semibold transition-colors ${
                            activeFilter === filter.id
                                ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]/40'
                        }`}
                    >
                        {filter.label}
                    </button>
                ))}
            </div>

            {hasAnyVisible ? (
                <div className="mt-6 space-y-8">
                    {pinnedProjects.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold tracking-[0.14em] text-[#DD3910] uppercase">
                                Pinned
                            </h3>
                            <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                                {pinnedProjects.map((project) => (
                                    <ProjectCard
                                        key={`pinned-${project.id}`}
                                        project={project}
                                        onOpen={onOpenProject}
                                        onRename={onRenameProject}
                                        onDelete={onDeleteProject}
                                        onTogglePin={onTogglePin}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {activeFilter !== 'pinned' && recentProjects.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between gap-3">
                                <h3 className="text-xs font-semibold tracking-[0.14em] text-[#6E6B64] uppercase">
                                    {showAllProjects
                                        ? 'All Projects'
                                        : 'Recently Opened & Edited'}
                                </h3>

                                {totalRecentCount > 6 && (
                                    <button
                                        type="button"
                                        onClick={onToggleShowAll}
                                        className="cursor-pointer text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] hover:underline"
                                    >
                                        {showAllProjects ? (
                                            <>Show less</>
                                        ) : (
                                            <>View all projects &rarr;</>
                                        )}
                                    </button>
                                )}
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                                {recentProjects.map((project) => (
                                    <ProjectCard
                                        key={project.id}
                                        project={project}
                                        onOpen={onOpenProject}
                                        onRename={onRenameProject}
                                        onDelete={onDeleteProject}
                                        onTogglePin={onTogglePin}
                                    />
                                ))}
                            </div>

                            {totalRecentCount > 6 && !showAllProjects && (
                                <div className="mt-5 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={onToggleShowAll}
                                        className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-5 py-2 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910]"
                                    >
                                        View all projects ({totalRecentCount})
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="mt-6 rounded-[4px] border border-dashed border-[#C9C2B2] bg-[#FAF8F2] px-6 py-12 text-center">
                    <p className="font-sans text-sm font-semibold text-[#252525]">
                        {searchQuery.trim() || activeFilter !== 'all'
                            ? 'No projects match the current filter.'
                            : 'No projects in your workspace yet.'}
                    </p>
                    <p className="mt-1 text-xs text-[#6E6B64]">
                        {searchQuery.trim() || activeFilter !== 'all'
                            ? 'Try clearing your search or switching to All projects.'
                            : 'Start a new project or restore the sample studio projects.'}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        {searchQuery.trim() || activeFilter !== 'all' ? (
                            <button
                                type="button"
                                onClick={() => {
                                    onSearchChange('');
                                    onFilterChange('all');
                                }}
                                className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#DD3910]"
                            >
                                Reset Filters
                            </button>
                        ) : (
                            <>
                                <a
                                    href="/workspace"
                                    className="rounded-[2px] bg-[#DD3910] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                                >
                                    Start New Project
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
