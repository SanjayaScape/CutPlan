import type { ReactNode } from 'react';
import { DashboardSidebar } from './DashboardSidebar';
import type { DashboardSection } from './types';

interface DashboardLayoutProps {
    activeSection: DashboardSection;
    onSelectSection: (section: DashboardSection) => void;
    username: string;
    projectCount: number;
    onRequestSignOut: () => void;
    children: ReactNode;
}

export function DashboardLayout({
    activeSection,
    onSelectSection,
    username,
    projectCount,
    onRequestSignOut,
    children,
}: DashboardLayoutProps) {
    return (
        <div className="flex min-h-screen w-full flex-col bg-[#F3F1E9] text-[#252525] lg:flex-row">
            <DashboardSidebar
                activeSection={activeSection}
                onSelectSection={onSelectSection}
                username={username}
                projectCount={projectCount}
                onRequestSignOut={onRequestSignOut}
            />

            <div className="flex min-w-0 flex-1 flex-col">
                <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-11">
                    {children}
                </main>

                <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-[#DFDACF] px-5 py-5 text-[11px] text-[#6E6B64] sm:px-8 lg:px-12">
                    <span>&copy; 2026 CutPlan</span>
                    <span>Fabric Cutting &amp; Pattern Nesting Workspace</span>
                </footer>
            </div>
        </div>
    );
}
