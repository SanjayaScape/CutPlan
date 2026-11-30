import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { CrossMark, CutPlanLogo } from '../CutPlanLogo';

interface AuthLayoutProps {
    children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <section className="grid min-h-screen w-full grid-cols-1 bg-[#F3F1E9] text-[#252525] lg:grid-cols-2">
            {/* Left — authentication form panel */}
            <div className="flex min-h-screen flex-col justify-between px-6 py-7 sm:px-12 lg:px-14 xl:px-20">
                <header className="flex items-center justify-between">
                    <Link
                        href="/"
                        aria-label="CutPlan Home"
                        className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
                    >
                        <CutPlanLogo variant="on-light" size="md" />
                    </Link>
                </header>

                <main className="mx-auto my-auto w-full max-w-md py-10">
                    {children}
                </main>

                <footer className="flex items-center justify-between border-t border-[#DFDACF] pt-5 text-[11px] text-[#6E6B64]">
                    <span>&copy; 2026 CutPlan</span>
                    <span>Fabric Cutting &amp; Pattern Nesting</span>
                </footer>
            </div>

            {/* Right — textile workshop editorial panel */}
            <aside className="relative hidden overflow-hidden bg-[#1D1C1A] lg:flex lg:flex-col lg:justify-end">
                <img
                    src="/bgSign.png"
                    alt="Pattern maker arranging garment templates on woven fabric at a cutting table"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                />
                <div
                    className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black/80"
                    aria-hidden="true"
                />

                <div className="relative z-10 p-10 xl:p-12">
                    <div
                        className="mb-4 h-[2px] w-10 bg-[#DD3910]"
                        aria-hidden="true"
                    />
                    <h2 className="font-display text-5xl leading-[0.95] font-normal tracking-[0.03em] text-white uppercase xl:text-6xl">
                        Precision in
                        <br />
                        Every Fabric Cut
                    </h2>
                    <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
                        Arrange garment patterns cleanly, reduce material waste,
                        and prepare measurable cutting plans before your team
                        steps up to the production table.
                    </p>

                    <div className="mt-8 flex items-center gap-10 border-t border-white/15 pt-6">
                        <div>
                            <p className="font-sans text-xl font-bold tracking-tight text-white">
                                192+
                            </p>
                            <p className="mt-0.5 text-xs text-white/70">
                                Active Studios
                            </p>
                        </div>
                        <div>
                            <p className="font-sans text-xl font-bold tracking-tight text-white">
                                1.46K+
                            </p>
                            <p className="mt-0.5 text-xs text-white/70">
                                Cutting Plans
                            </p>
                        </div>
                    </div>
                </div>
            </aside>
        </section>
    );
}
