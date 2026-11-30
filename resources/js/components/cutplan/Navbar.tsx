import { useState } from 'react';
import { CutPlanLogo } from './CutPlanLogo';

const NAV_LINKS = [
    { label: 'Keunggulan', href: '#keunggulan' },
    { label: 'Simulasi', href: '#simulasi' },
    { label: 'Testimoni', href: '#testimoni' },
];

export function Navbar() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="relative z-20 w-full">
            <div className="flex w-full items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
                <div className="flex items-center gap-10 lg:gap-14">
                    <a
                        href="#"
                        aria-label="CutPlan Beranda"
                        className="focus:outline-none"
                    >
                        <CutPlanLogo variant="on-orange" size="md" />
                    </a>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-8 md:flex"
                    >
                        {NAV_LINKS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="text-base leading-relaxed font-medium tracking-wide text-white/90 transition-colors hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>
                </div>

                <div className="flex items-center gap-3">
                    <a
                        href="/login"
                        className="rounded-[2px] border border-white/30 bg-white/10 px-6 py-2.5 text-base font-semibold text-white backdrop-blur-md transition-colors hover:border-white/50 hover:bg-white/20"
                    >
                        Masuk
                    </a>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-expanded={mobileOpen}
                        aria-label="Buka menu navigasi"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-white/25 text-white md:hidden"
                    >
                        <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            className="h-5 w-5"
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
                    aria-label="Navigasi seluler"
                    className="border-t border-white/15 bg-[#C8320D] px-5 py-3 md:hidden"
                >
                    <div className="flex flex-col gap-2.5">
                        {NAV_LINKS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className="py-1 text-base font-medium text-white/90 hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </div>
                </nav>
            )}
        </header>
    );
}
