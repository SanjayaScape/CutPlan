import { Link } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { CrossMark, CutPlanLogo } from '../CutPlanLogo';
import type { DashboardSection } from './types';

interface DashboardSidebarProps {
    activeSection: DashboardSection;
    onSelectSection: (section: DashboardSection) => void;
    username: string;
    onRequestSignOut: () => void;
}

interface NavItem {
    id: DashboardSection;
    label: string;
    icon: ReactNode;
}

export function DashboardSidebar({
    activeSection,
    onSelectSection,
    username,
    onRequestSignOut,
}: DashboardSidebarProps) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    const initials = username
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const mainItems: NavItem[] = [
        {
            id: 'overview',
            label: 'Overview',
            icon: (
                <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                >
                    <rect
                        x="3"
                        y="3"
                        width="6"
                        height="6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                    <rect
                        x="11"
                        y="3"
                        width="6"
                        height="6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                    <rect
                        x="3"
                        y="11"
                        width="6"
                        height="6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                    <rect
                        x="11"
                        y="11"
                        width="6"
                        height="6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                </svg>
            ),
        },
        {
            id: 'projects',
            label: 'My Projects',
            icon: (
                <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                >
                    <path
                        d="M3 5.5H8.5L10 7.5H17V15.5H3V5.5Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="miter"
                    />
                </svg>
            ),
        },
        {
            id: 'library',
            label: 'Pattern Library',
            icon: (
                <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                >
                    <path
                        d="M4 4.5H12L16 8.5V15.5H4V4.5Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                    <path
                        d="M7 10H13M7 12.8H11"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                </svg>
            ),
        },
    ];

    const secondaryItems: NavItem[] = [
        {
            id: 'settings',
            label: 'Settings',
            icon: (
                <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                >
                    <circle
                        cx="10"
                        cy="10"
                        r="2.6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                    />
                    <path
                        d="M10 3V5M10 15V17M3 10H5M15 10H17M5.1 5.1L6.5 6.5M13.5 13.5L14.9 14.9M14.9 5.1L13.5 6.5M6.5 13.5L5.1 14.9"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                    />
                </svg>
            ),
        },
    ];

    const handleNavClick = (section: DashboardSection) => {
        onSelectSection(section);
        setMobileOpen(false);
        setProfileMenuOpen(false);
    };

    const renderNavButton = (item: NavItem) => {
        const isActive = activeSection === item.id;
        return (
            <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full cursor-pointer items-center justify-between rounded-[2px] px-3 py-2.5 text-left text-sm transition-colors ${
                    isActive
                        ? 'bg-[#DD3910] font-semibold text-white'
                        : 'font-medium text-[#252525]/80 hover:bg-[#EFECE3] hover:text-[#252525]'
                }`}
            >
                <span className="flex items-center gap-3">
                    <span
                        className={
                            isActive
                                ? 'text-white'
                                : 'text-[#6E6B64] transition-colors group-hover:text-[#DD3910]'
                        }
                    >
                        {item.icon}
                    </span>
                    <span>{item.label}</span>
                </span>
            </button>
        );
    };

    return (
        <>
            {/* Mobile & Tablet Top Bar */}
            <header className="sticky top-0 z-30 border-b border-[#DFDACF] bg-[#FAF8F2] lg:hidden">
                <div className="flex items-center justify-between px-4 py-3.5 sm:px-6">
                    <Link
                        href="/"
                        aria-label="CutPlan Home"
                        className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
                    >
                        <CutPlanLogo variant="on-light" size="sm" />
                    </Link>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-xs font-semibold tracking-wider text-[#6E6B64] uppercase sm:inline">
                            {activeSection === 'overview'
                                ? 'Overview'
                                : activeSection === 'projects'
                                  ? 'My Projects'
                                  : activeSection === 'library'
                                    ? 'Pattern Library'
                                    : 'Settings'}
                        </span>

                        <button
                            type="button"
                            onClick={() => setMobileOpen((prev) => !prev)}
                            aria-expanded={mobileOpen}
                            aria-label="Toggle dashboard navigation"
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-[#DFDACF] bg-white text-[#252525] transition-colors hover:border-[#DD3910]"
                        >
                            <svg
                                viewBox="0 0 20 20"
                                fill="none"
                                className="h-4 w-4"
                                aria-hidden="true"
                            >
                                {mobileOpen ? (
                                    <path
                                        d="M5 5L15 15M15 5L5 15"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="square"
                                    />
                                ) : (
                                    <path
                                        d="M3 6H17M3 10H17M3 14H17"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="square"
                                    />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {mobileOpen && (
                    <nav
                        aria-label="Mobile dashboard navigation"
                        className="border-t border-[#DFDACF] bg-[#FAF8F2] px-4 py-4 sm:px-6"
                    >
                        <div className="space-y-1">
                            {mainItems.map(renderNavButton)}
                        </div>
                        <div className="my-3 border-t border-[#DFDACF]" />
                        <div className="space-y-1">
                            {secondaryItems.map(renderNavButton)}
                        </div>
                        <div className="mt-4 border-t border-[#DFDACF] pt-4">
                            <button
                                type="button"
                                onClick={() =>
                                    setProfileMenuOpen((prev) => !prev)
                                }
                                aria-expanded={profileMenuOpen}
                                className="flex w-full cursor-pointer items-center justify-between rounded-[2px] p-2 text-left transition-colors hover:bg-[#EFECE3]"
                            >
                                <div className="flex items-center gap-2.5">
                                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] bg-[#252525] text-xs font-bold text-white">
                                        {initials}
                                    </span>
                                    <div>
                                        <p className="text-xs font-semibold text-[#252525]">
                                            {username}
                                        </p>
                                        <p className="text-[11px] text-[#6E6B64]">
                                            Pattern Maker
                                        </p>
                                    </div>
                                </div>
                                <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    className={`h-3.5 w-3.5 shrink-0 text-[#6E6B64] transition-transform ${
                                        profileMenuOpen ? 'rotate-180' : ''
                                    }`}
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M4 6L8 10L12 6"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="square"
                                    />
                                </svg>
                            </button>

                            {profileMenuOpen && (
                                <div className="mt-2 rounded-[2px] border border-[#DFDACF] bg-white p-1.5">
                                    <Link
                                        href="/"
                                        className="flex w-full items-center justify-between rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                                    >
                                        <span>Landing Page</span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProfileMenuOpen(false);
                                            setMobileOpen(false);
                                            onRequestSignOut();
                                        }}
                                        className="flex w-full cursor-pointer items-center justify-between rounded-[2px] px-2.5 py-2 text-left text-xs font-semibold text-[#DD3910] hover:bg-[#FFF4F0]"
                                    >
                                        <span>Sign Out</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </nav>
                )}
            </header>

            {/* Desktop Sticky Sidebar */}
            <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#DFDACF] lg:bg-[#FAF8F2] lg:px-5 lg:py-7">
                <div>
                    <div className="flex items-center justify-between px-2">
                        <Link
                            href="/"
                            aria-label="CutPlan Home"
                            className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
                        >
                            <CutPlanLogo variant="on-light" size="md" />
                        </Link>
                        <CrossMark className="h-3.5 w-3.5 rotate-[32deg] opacity-75" />
                    </div>

                    <nav
                        aria-label="Workspace navigation"
                        className="mt-9 space-y-6"
                    >
                        <div>
                            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-[#6E6B64] uppercase">
                                Workspace
                            </p>
                            <div className="space-y-1">
                                {mainItems.map(renderNavButton)}
                            </div>
                        </div>

                        <div className="border-t border-[#DFDACF] pt-5">
                            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-[#6E6B64] uppercase">
                                Preferences
                            </p>
                            <div className="space-y-1">
                                {secondaryItems.map(renderNavButton)}
                            </div>
                        </div>
                    </nav>
                </div>

                {/* Bottom User Profile */}
                <div className="relative border-t border-[#DFDACF] pt-5">
                    {profileMenuOpen && (
                        <div className="mb-2 rounded-[2px] border border-[#DFDACF] bg-white p-1.5">
                            <Link
                                href="/"
                                className="flex w-full items-center justify-between rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#252525] hover:bg-[#FAF8F2]"
                            >
                                <span>Landing Page</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => {
                                    setProfileMenuOpen(false);
                                    onRequestSignOut();
                                }}
                                className="flex w-full cursor-pointer items-center justify-between rounded-[2px] px-2.5 py-2 text-left text-xs font-semibold text-[#DD3910] hover:bg-[#FFF4F0]"
                            >
                                <span>Sign Out</span>
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setProfileMenuOpen((prev) => !prev)}
                        aria-expanded={profileMenuOpen}
                        className="flex w-full cursor-pointer items-center justify-between rounded-[2px] p-2 text-left transition-colors hover:bg-[#EFECE3]"
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#252525] text-xs font-bold text-white">
                                {initials}
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#252525]">
                                    {username}
                                </p>
                                <p className="truncate text-[11px] text-[#6E6B64]">
                                    Pattern Maker
                                </p>
                            </div>
                        </div>
                        <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            className={`h-3.5 w-3.5 shrink-0 text-[#6E6B64] transition-transform ${
                                profileMenuOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                        >
                            <path
                                d="M4 10L8 6L12 10"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="square"
                            />
                        </svg>
                    </button>
                </div>
            </aside>
        </>
    );
}
