import { Link, router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import type { SharedAuthPageProps } from '../../../types';
import { CutPlanLogo } from '../CutPlanLogo';

interface AccountLayoutProps {
    activeTab: 'profile' | 'password' | 'sessions';
    title: string;
    subtitle: string;
    description: string;
    children: ReactNode;
}

const ACCOUNT_TABS: Array<{
    id: 'profile' | 'password' | 'sessions';
    label: string;
    href: string;
}> = [
    { id: 'profile', label: 'Profile', href: '/account/profile' },
    { id: 'password', label: 'Change Password', href: '/account/password' },
    { id: 'sessions', label: 'Active Sessions', href: '/account/sessions' },
];

export function AccountLayout({
    activeTab,
    title,
    subtitle,
    description,
    children,
}: AccountLayoutProps) {
    const { auth, flash } = usePage<SharedAuthPageProps>().props;
    const [signingOut, setSigningOut] = useState(false);

    const handleSignOut = () => {
        if (signingOut) {
            return;
        }
        setSigningOut(true);
        router.post(
            '/logout',
            {},
            {
                onFinish: () => setSigningOut(false),
            },
        );
    };

    const isVerified = Boolean(
        auth.user?.is_verified ?? auth.user?.email_verified_at,
    );

    return (
        <div className="flex min-h-screen flex-col bg-[#F3F1E9] text-[#252525]">
            <header className="border-b border-[#DFDACF] bg-[#FAF8F2]">
                <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
                    <Link
                        href="/"
                        aria-label="CutPlan Home"
                        className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
                    >
                        <CutPlanLogo variant="on-light" size="sm" />
                    </Link>

                    <div className="flex items-center gap-4">
                        <Link
                            href={isVerified ? '/dashboard' : '/email/verify'}
                            className="text-xs font-semibold text-[#6E6B64] transition-colors hover:text-[#DD3910]"
                        >
                            &larr;{' '}
                            {isVerified
                                ? 'Back to Workspace'
                                : 'Email Verification'}
                        </Link>

                        <button
                            type="button"
                            onClick={handleSignOut}
                            disabled={signingOut}
                            className="cursor-pointer rounded-[2px] border border-[#DFDACF] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#252525] transition-colors hover:border-[#DD3910] hover:text-[#DD3910] disabled:opacity-50"
                        >
                            {signingOut ? 'Signing Out...' : 'Sign Out'}
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 lg:py-12">
                <div className="border-b border-[#DFDACF] pb-6">
                    <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase">
                        {subtitle}
                    </p>
                    <h1 className="mt-2 font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] uppercase sm:text-5xl">
                        {title}
                    </h1>
                    <p className="mt-2 text-sm text-[#6E6B64]">{description}</p>
                </div>

                <nav
                    aria-label="Account navigation"
                    className="mt-6 flex flex-wrap gap-2"
                >
                    {ACCOUNT_TABS.map((tab) => {
                        const isActive = tab.id === activeTab;
                        return (
                            <Link
                                key={tab.id}
                                href={tab.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`rounded-[2px] border px-4 py-2 text-xs font-semibold transition-colors ${
                                    isActive
                                        ? 'border-[#DD3910] bg-[#DD3910] text-white'
                                        : 'border-[#DFDACF] bg-white text-[#252525] hover:border-[#252525]/40'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        );
                    })}
                </nav>

                {flash?.status && (
                    <div
                        role="status"
                        className="mt-6 rounded-[2px] border border-[#DD3910]/40 bg-white px-4 py-3 text-xs font-medium text-[#252525]"
                    >
                        {flash.status}
                    </div>
                )}

                {flash?.error && (
                    <div
                        role="alert"
                        className="mt-6 rounded-[2px] border border-[#DD3910] bg-[#FFF4F0] px-4 py-3 text-xs font-medium text-[#DD3910]"
                    >
                        {flash.error}
                    </div>
                )}

                <div className="mt-6">{children}</div>
            </main>

            <footer className="mx-auto flex w-full max-w-5xl items-center justify-between border-t border-[#DFDACF] px-5 py-5 text-[11px] text-[#6E6B64] sm:px-8">
                <span>&copy; 2026 CutPlan</span>
                <span>Account &amp; Security</span>
            </footer>
        </div>
    );
}
