import { Head, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardLayout } from '../components/cutplan/dashboard/DashboardLayout';
import {
    AddPatternModal,
    CreateProjectModal,
    EditPatternModal,
    ProjectPreviewModal,
    RenameProjectModal,
    SignOutConfirmModal,
} from '../components/cutplan/dashboard/DashboardModals';
import { NewNestingCTA } from '../components/cutplan/dashboard/NewNestingCTA';
import { PatternLibraryPreview } from '../components/cutplan/dashboard/PatternLibraryPreview';
import { RecentProjects } from '../components/cutplan/dashboard/RecentProjects';
import { SettingsView } from '../components/cutplan/dashboard/SettingsView';
import type {
    DashboardPageProps,
    DashboardProject,
    DashboardSection,
    PatternCategoryItem,
    PatternFilterId,
    ProjectFilterId,
} from '../components/cutplan/dashboard/types';
import { WelcomeSection } from '../components/cutplan/dashboard/WelcomeSection';
import type { SharedAuthPageProps } from '../types';

export default function Dashboard({
    projects,
    patternLibrary,
    dashboardError,
}: DashboardPageProps) {
    const { auth, flash } = usePage<SharedAuthPageProps>().props;
    const username = auth.user?.name ?? 'Pattern Maker';

    const [activeSection, setActiveSection] =
        useState<DashboardSection>('overview');

    const [searchQuery, setSearchQuery] = useState('');
    const [projectFilter, setProjectFilter] = useState<ProjectFilterId>('all');
    const [showAllProjects, setShowAllProjects] = useState(false);
    const [patternSearchQuery, setPatternSearchQuery] = useState('');
    const [patternFilter, setPatternFilter] = useState<PatternFilterId>('all');

    const [previewProject, setPreviewProject] =
        useState<DashboardProject | null>(null);
    const [renamingProject, setRenamingProject] =
        useState<DashboardProject | null>(null);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [addPatternModalOpen, setAddPatternModalOpen] = useState(false);
    const [editingPattern, setEditingPattern] =
        useState<PatternCategoryItem | null>(null);
    const [signOutModalOpen, setSignOutModalOpen] = useState(false);

    const overviewRef = useRef<HTMLDivElement | null>(null);
    const projectsRef = useRef<HTMLDivElement | null>(null);
    const libraryRef = useRef<HTMLDivElement | null>(null);
    const programmaticScrollUntilRef = useRef(0);

    const isWorkspacePage = activeSection !== 'settings';

    const scrollToWorkspaceSection = useCallback(
        (section: 'overview' | 'projects' | 'library') => {
            const targetRef =
                section === 'overview'
                    ? overviewRef
                    : section === 'projects'
                      ? projectsRef
                      : libraryRef;

            if (!targetRef.current) {
                return;
            }

            programmaticScrollUntilRef.current = Date.now() + 650;
            if (section === 'overview') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                targetRef.current.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                });
            }
        },
        [],
    );

    const handleSelectSection = (section: DashboardSection) => {
        if (section === 'settings') {
            setActiveSection('settings');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        const wasSettings = activeSection === 'settings';
        setActiveSection(section);

        if (wasSettings) {
            setTimeout(() => scrollToWorkspaceSection(section), 60);
        } else {
            scrollToWorkspaceSection(section);
        }
    };

    useEffect(() => {
        if (!isWorkspacePage) {
            return;
        }

        const handleScroll = () => {
            if (Date.now() < programmaticScrollUntilRef.current) {
                return;
            }

            const nearBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 40;

            if (nearBottom && libraryRef.current) {
                setActiveSection((prev) =>
                    prev === 'library' ? prev : 'library',
                );
                return;
            }

            const offset = 180;
            const libraryTop =
                libraryRef.current?.getBoundingClientRect().top ?? Infinity;
            const projectsTop =
                projectsRef.current?.getBoundingClientRect().top ?? Infinity;

            let nextSection: DashboardSection = 'overview';
            if (libraryTop <= offset) {
                nextSection = 'library';
            } else if (projectsTop <= offset) {
                nextSection = 'projects';
            }

            setActiveSection((prev) =>
                prev === nextSection ? prev : nextSection,
            );
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [isWorkspacePage]);

    const { pinnedProjects, recentProjects, totalRecentCount } = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        const matchesFilterAndSearch = (project: DashboardProject) => {
            if (projectFilter === 'pinned' && !project.pinned) {
                return false;
            }
            if (
                projectFilter !== 'all' &&
                projectFilter !== 'pinned' &&
                project.status !== projectFilter
            ) {
                return false;
            }
            if (!query) {
                return true;
            }
            return (
                project.name.toLowerCase().includes(query) ||
                project.categoryLabel.toLowerCase().includes(query) ||
                project.fabricSpec.toLowerCase().includes(query) ||
                (project.description ?? '').toLowerCase().includes(query)
            );
        };

        const matching = projects.filter(matchesFilterAndSearch);

        const pinned = [...matching]
            .filter((project) => project.pinned)
            .sort((a, b) => b.editedAt - a.editedAt);

        const recentSorted = [...matching].sort(
            (a, b) => b.editedAt - a.editedAt,
        );

        const visibleRecent = showAllProjects
            ? recentSorted
            : recentSorted.slice(0, 6);

        return {
            pinnedProjects: pinned,
            recentProjects: visibleRecent,
            totalRecentCount: recentSorted.length,
        };
    }, [projects, searchQuery, projectFilter, showAllProjects]);

    const filteredPatterns = useMemo(() => {
        const query = patternSearchQuery.trim().toLowerCase();

        const matching = patternLibrary.filter((pattern) => {
            if (patternFilter === 'pinned' && !pattern.pinned) {
                return false;
            }
            if (
                patternFilter !== 'all' &&
                patternFilter !== 'pinned' &&
                pattern.category !== patternFilter
            ) {
                return false;
            }
            if (!query) {
                return true;
            }
            return (
                pattern.name.toLowerCase().includes(query) ||
                pattern.subtitle.toLowerCase().includes(query)
            );
        });

        return [...matching].sort(
            (a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0),
        );
    }, [patternLibrary, patternSearchQuery, patternFilter]);

    const handleOpenProject = (project: DashboardProject) => {
        setPreviewProject(project);
    };

    const handleTogglePin = (project: DashboardProject) => {
        router.patch(
            `/dashboard/projects/${project.id}/pin`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDeleteProject = (project: DashboardProject) => {
        router.delete(`/dashboard/projects/${project.id}`, {
            preserveScroll: true,
        });
    };

    const handleSelectCategory = (category: PatternCategoryItem) => {
        router.visit(
            `/workspace${category.category !== 'custom' ? `?category=${category.category}` : ''}`,
        );
    };

    const handleDeletePattern = (category: PatternCategoryItem) => {
        if (!category.numericId) {
            return;
        }
        router.delete(`/dashboard/patterns/${category.numericId}`, {
            preserveScroll: true,
        });
    };

    const handleTogglePinPattern = (category: PatternCategoryItem) => {
        router.patch(
            '/dashboard/patterns/pin',
            { pattern_key: category.id },
            { preserveScroll: true },
        );
    };

    const activeError = dashboardError ?? flash?.error ?? null;

    return (
        <>
            <Head title="Dashboard" />
            <DashboardLayout
                activeSection={activeSection}
                onSelectSection={handleSelectSection}
                username={username}
                onRequestSignOut={() => setSignOutModalOpen(true)}
            >
                {activeError && (
                    <div
                        role="alert"
                        className="mb-6 rounded-[2px] border border-[#DD3910] bg-[#FFF4F0] px-4 py-3 text-xs font-medium text-[#DD3910]"
                    >
                        {activeError}
                    </div>
                )}

                {isWorkspacePage ? (
                    <div className="space-y-12 lg:space-y-14">
                        <div
                            id="section-overview"
                            ref={overviewRef}
                            className="scroll-mt-20 space-y-10"
                        >
                            <WelcomeSection username={username} />

                            <NewNestingCTA />
                        </div>

                        <div
                            id="section-projects"
                            ref={projectsRef}
                            className="scroll-mt-20"
                        >
                            <RecentProjects
                                pinnedProjects={pinnedProjects}
                                recentProjects={recentProjects}
                                totalRecentCount={totalRecentCount}
                                totalCount={projects.length}
                                showAllProjects={showAllProjects}
                                onToggleShowAll={() =>
                                    setShowAllProjects((prev) => !prev)
                                }
                                searchQuery={searchQuery}
                                onSearchChange={setSearchQuery}
                                activeFilter={projectFilter}
                                onFilterChange={setProjectFilter}
                                onOpenProject={handleOpenProject}
                                onRenameProject={setRenamingProject}
                                onDeleteProject={handleDeleteProject}
                                onTogglePin={handleTogglePin}
                                onCreateProject={() => setCreateModalOpen(true)}
                            />
                        </div>

                        <div
                            id="section-library"
                            ref={libraryRef}
                            className="scroll-mt-20 border-t border-[#DFDACF] pt-10"
                        >
                            <PatternLibraryPreview
                                categories={filteredPatterns}
                                totalCount={patternLibrary.length}
                                searchQuery={patternSearchQuery}
                                onSearchChange={setPatternSearchQuery}
                                activeFilter={patternFilter}
                                onFilterChange={setPatternFilter}
                                onSelectCategory={handleSelectCategory}
                                onEditCategory={setEditingPattern}
                                onDeleteCategory={handleDeletePattern}
                                onTogglePinCategory={handleTogglePinPattern}
                                onAddPattern={() =>
                                    setAddPatternModalOpen(true)
                                }
                            />
                        </div>
                    </div>
                ) : (
                    <SettingsView key={username} username={username} />
                )}
            </DashboardLayout>

            <ProjectPreviewModal
                project={previewProject}
                onClose={() => setPreviewProject(null)}
            />

            {renamingProject && (
                <RenameProjectModal
                    key={renamingProject.id}
                    project={renamingProject}
                    onClose={() => setRenamingProject(null)}
                />
            )}

            <CreateProjectModal
                open={createModalOpen}
                onClose={() => setCreateModalOpen(false)}
            />

            <AddPatternModal
                open={addPatternModalOpen}
                onClose={() => setAddPatternModalOpen(false)}
            />

            {editingPattern && (
                <EditPatternModal
                    key={editingPattern.id}
                    pattern={editingPattern}
                    onClose={() => setEditingPattern(null)}
                />
            )}

            <SignOutConfirmModal
                open={signOutModalOpen}
                onCancel={() => setSignOutModalOpen(false)}
            />
        </>
    );
}
