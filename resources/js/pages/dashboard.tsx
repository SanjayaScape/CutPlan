import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { DashboardLayout } from '../components/cutplan/dashboard/DashboardLayout';
import {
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
import { PatternLibraryView } from '../components/cutplan/dashboard/PatternLibraryView';
import { RecentProjects } from '../components/cutplan/dashboard/RecentProjects';
import { SettingsView } from '../components/cutplan/dashboard/SettingsView';
import type {
    DashboardSection,
    MockProject,
    PatternCategoryId,
    PatternCategoryItem,
} from '../components/cutplan/dashboard/types';
import { WelcomeSection } from '../components/cutplan/dashboard/WelcomeSection';

export default function Dashboard() {
    const [activeSection, setActiveSection] =
        useState<DashboardSection>('overview');
    const [username, setUsername] = useState('Raka Pratama');
    const [projects, setProjects] = useState<MockProject[]>(
        INITIAL_MOCK_PROJECTS,
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [libraryCategoryFilter, setLibraryCategoryFilter] = useState<
        PatternCategoryId | 'all'
    >('all');

    const [previewProject, setPreviewProject] = useState<MockProject | null>(
        null,
    );
    const [renamingProject, setRenamingProject] = useState<MockProject | null>(
        null,
    );
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [signOutModalOpen, setSignOutModalOpen] = useState(false);

    const filteredProjects = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return projects;
        }
        return projects.filter(
            (project) =>
                project.name.toLowerCase().includes(query) ||
                project.categoryLabel.toLowerCase().includes(query) ||
                project.fabricSpec.toLowerCase().includes(query),
        );
    }, [projects, searchQuery]);

    const recentOverviewProjects = filteredProjects.slice(0, 3);

    const handleRenameConfirm = (projectId: string, nextName: string) => {
        setProjects((prev) =>
            prev.map((item) =>
                item.id === projectId
                    ? { ...item, name: nextName, lastEdited: 'Edited just now' }
                    : item,
            ),
        );
        setRenamingProject(null);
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
            PATTERN_CATEGORIES.find((cat) => cat.id === categoryId) ??
            PATTERN_CATEGORIES[0];

        const nextProject: MockProject = {
            id: `proj-${Date.now()}`,
            name,
            category: category.id,
            categoryLabel: category.name,
            fabricSpec: fabric,
            pieceCount: category.pieceCount,
            lastEdited: 'Created just now',
            status: 'Draft',
            previewPaths: category.previewPaths,
            pieceLabels: category.samplePieces.map((piece) => piece.name),
        };

        setProjects((prev) => [nextProject, ...prev]);
    };

    const handleSelectCategory = (category: PatternCategoryItem) => {
        setLibraryCategoryFilter(category.id);
        setActiveSection('library');
    };

    return (
        <>
            <Head title="Dashboard" />
            <DashboardLayout
                activeSection={activeSection}
                onSelectSection={setActiveSection}
                username={username}
                projectCount={projects.length}
                onRequestSignOut={() => setSignOutModalOpen(true)}
            >
                {activeSection === 'overview' && (
                    <div className="space-y-12 lg:space-y-14">
                        <WelcomeSection username={username} />

                        <NewNestingCTA />

                        <RecentProjects
                            projects={recentOverviewProjects}
                            totalCount={projects.length}
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            onOpenProject={setPreviewProject}
                            onRenameProject={setRenamingProject}
                            onDeleteProject={handleDeleteProject}
                            onViewAll={() => setActiveSection('projects')}
                            onRestoreDefaults={() =>
                                setProjects(INITIAL_MOCK_PROJECTS)
                            }
                        />

                        <div className="border-t border-[#DFDACF] pt-10">
                            <PatternLibraryPreview
                                categories={PATTERN_CATEGORIES}
                                onSelectCategory={handleSelectCategory}
                                onBrowseAll={() => {
                                    setLibraryCategoryFilter('all');
                                    setActiveSection('library');
                                }}
                            />
                        </div>
                    </div>
                )}

                {activeSection === 'projects' && (
                    <div className="space-y-8">
                        <div className="flex flex-col gap-4 border-b border-[#DFDACF] pb-6 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                                    Workspace Archive
                                </p>
                                <h1 className="mt-2 font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-5xl">
                                    My Projects
                                </h1>
                                <p className="mt-2 text-sm text-[#6E6B64]">
                                    Manage your mock fabric layouts, rename
                                    plans, or jump back into the simulator.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setCreateModalOpen(true)}
                                className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                            >
                                + New Mock Project
                            </button>
                        </div>

                        <RecentProjects
                            projects={filteredProjects}
                            totalCount={projects.length}
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            onOpenProject={setPreviewProject}
                            onRenameProject={setRenamingProject}
                            onDeleteProject={handleDeleteProject}
                            onViewAll={() => setActiveSection('projects')}
                            onRestoreDefaults={() =>
                                setProjects(INITIAL_MOCK_PROJECTS)
                            }
                            showViewAll={false}
                            title="All Cutting Plans"
                            subtitle="Click any project to inspect pieces or continue in the simulator."
                        />
                    </div>
                )}

                {activeSection === 'library' && (
                    <PatternLibraryView
                        categories={PATTERN_CATEGORIES}
                        selectedCategoryId={libraryCategoryFilter}
                        onSelectCategoryId={setLibraryCategoryFilter}
                    />
                )}

                {activeSection === 'settings' && (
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

            <SignOutConfirmModal
                open={signOutModalOpen}
                onCancel={() => setSignOutModalOpen(false)}
            />
        </>
    );
}
