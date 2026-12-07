import { Head, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SharedAuthPageProps } from '../types';
import { DashboardLayout } from '../components/cutplan/dashboard/DashboardLayout';
import {
    AddPatternModal,
    CreateProjectModal,
    ProjectPreviewModal,
    RenameProjectModal,
    SignOutConfirmModal,
} from '../components/cutplan/dashboard/DashboardModals';
import {
    INITIAL_MOCK_PROJECTS,
    PATTERN_CATEGORIES,
} from '../components/cutplan/dashboard/mockData';
import { NewNestingCTA } from '../components/cutplan/dashboard/NewNestingCTA';
import { PatternLibraryPreview } from '../components/cutplan/dashboard/PatternLibraryPreview';
import { RecentProjects } from '../components/cutplan/dashboard/RecentProjects';
import { SettingsView } from '../components/cutplan/dashboard/SettingsView';
import type {
    DashboardSection,
    MockProject,
    PatternCategoryId,
    PatternCategoryItem,
    ProjectFilterId,
} from '../components/cutplan/dashboard/types';
import { WelcomeSection } from '../components/cutplan/dashboard/WelcomeSection';

export default function Dashboard() {
    const { auth } = usePage<SharedAuthPageProps>().props;
    const [activeSection, setActiveSection] =
        useState<DashboardSection>('overview');
    const [username, setUsername] = useState(auth.user?.name ?? 'Raka Pratama');
    const [projects, setProjects] = useState<MockProject[]>(
        INITIAL_MOCK_PROJECTS,
    );
    const [patterns, setPatterns] =
        useState<PatternCategoryItem[]>(PATTERN_CATEGORIES);

    const [searchQuery, setSearchQuery] = useState('');
    const [projectFilter, setProjectFilter] = useState<ProjectFilterId>('all');
    const [showAllProjects, setShowAllProjects] = useState(false);
    const [patternSearchQuery, setPatternSearchQuery] = useState('');
    const [patternFilter, setPatternFilter] = useState<
        PatternCategoryId | 'all'
    >('all');

    const [previewProject, setPreviewProject] = useState<MockProject | null>(
        null,
    );
    const [renamingProject, setRenamingProject] = useState<MockProject | null>(
        null,
    );
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [addPatternModalOpen, setAddPatternModalOpen] = useState(false);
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

        const matchesFilterAndSearch = (project: MockProject) => {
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
                project.fabricSpec.toLowerCase().includes(query)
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

        return patterns.filter((pattern) => {
            if (patternFilter !== 'all' && pattern.category !== patternFilter) {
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
    }, [patterns, patternSearchQuery, patternFilter]);

    const handleOpenProject = (project: MockProject) => {
        const openedProject: MockProject = {
            ...project,
            lastEdited: 'Opened just now',
            editedAt: Date.now(),
        };
        setProjects((prev) =>
            prev.map((item) => (item.id === project.id ? openedProject : item)),
        );
        setPreviewProject(openedProject);
    };

    const handleRenameConfirm = (projectId: string, nextName: string) => {
        setProjects((prev) =>
            prev.map((item) =>
                item.id === projectId
                    ? {
                          ...item,
                          name: nextName,
                          lastEdited: 'Edited just now',
                          editedAt: Date.now(),
                      }
                    : item,
            ),
        );
        setRenamingProject(null);
    };

    const handleTogglePin = (project: MockProject) => {
        setProjects((prev) =>
            prev.map((item) =>
                item.id === project.id
                    ? { ...item, pinned: !item.pinned }
                    : item,
            ),
        );
    };

    const handleDeleteProject = (project: MockProject) => {
        setProjects((prev) => prev.filter((item) => item.id !== project.id));
    };

    const handleCreateProject = (
        name: string,
        categoryId: PatternCategoryId,
        fabric: string,
    ) => {
        const category =
            patterns.find((cat) => cat.category === categoryId) ?? patterns[0];

        const nextProject: MockProject = {
            id: `proj-${Date.now()}`,
            name,
            category: category.category,
            categoryLabel: category.name,
            fabricSpec: fabric,
            pieceCount: category.pieceCount,
            lastEdited: 'Created just now',
            editedAt: Date.now(),
            pinned: false,
            status: 'Draft',
            previewPaths: category.previewPaths,
            pieceLabels: category.samplePieces.map((piece) => piece.name),
        };

        setProjects((prev) => [nextProject, ...prev]);
    };

    const handleAddPattern = (newPattern: PatternCategoryItem) => {
        setPatterns((prev) => [...prev, newPattern]);
    };

    const handleSelectCategory = (category: PatternCategoryItem) => {
        router.visit(
            `/workspace${category.category !== 'custom' ? `?category=${category.category}` : ''}`,
        );
    };

    const nextPatternNumber = String(patterns.length + 1).padStart(2, '0');

    return (
        <>
            <Head title="Dashboard" />
            <DashboardLayout
                activeSection={activeSection}
                onSelectSection={handleSelectSection}
                username={username}
                onRequestSignOut={() => setSignOutModalOpen(true)}
            >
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
                                onRestoreDefaults={() =>
                                    setProjects(INITIAL_MOCK_PROJECTS)
                                }
                            />
                        </div>

                        <div
                            id="section-library"
                            ref={libraryRef}
                            className="scroll-mt-20 border-t border-[#DFDACF] pt-10"
                        >
                            <PatternLibraryPreview
                                categories={filteredPatterns}
                                searchQuery={patternSearchQuery}
                                onSearchChange={setPatternSearchQuery}
                                activeFilter={patternFilter}
                                onFilterChange={setPatternFilter}
                                onSelectCategory={handleSelectCategory}
                                onAddPattern={() =>
                                    setAddPatternModalOpen(true)
                                }
                            />
                        </div>
                    </div>
                ) : (
                    <SettingsView
                        username={username}
                        onUpdateUsername={setUsername}
                    />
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
                    onConfirm={handleRenameConfirm}
                />
            )}

            <CreateProjectModal
                open={createModalOpen}
                onClose={() => setCreateModalOpen(false)}
                onCreate={handleCreateProject}
            />

            <AddPatternModal
                open={addPatternModalOpen}
                onClose={() => setAddPatternModalOpen(false)}
                onAddPattern={handleAddPattern}
                nextNumber={nextPatternNumber}
            />

            <SignOutConfirmModal
                open={signOutModalOpen}
                onCancel={() => setSignOutModalOpen(false)}
            />
        </>
    );
}
