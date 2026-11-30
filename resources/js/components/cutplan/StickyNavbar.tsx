import { useEffect, useState } from 'react';
import { CutPlanLogo } from './CutPlanLogo';

const NAV_LINKS = [
    { label: 'Keunggulan', href: '#keunggulan' },
    { label: 'Simulasi', href: '#simulasi' },
    { label: 'Testimoni', href: '#testimoni' },
];

export function StickyNavbar() {
    const [visible, setVisible] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const hero = document.getElementById('hero');
        if (!hero) {
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                const isPastHero = !entry.isIntersecting;
                setVisible(isPastHero);
                if (!isPastHero) {
                    setMobileOpen(false);
                }
            },
            { threshold: 0 },
        );

        observer.observe(hero);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            className={`fixed top-3 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-5xl -translate-x-1/2 transition-all duration-300 ${
                visible
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-4 opacity-0'
            }`}
            aria-hidden={!visible}
        >
            <div className="rounded-[4px] border border-white/65 bg-[#F3F1E9]/72 px-5 py-3 shadow-[0_8px_30px_rgba(37,37,37,0.08)] backdrop-blur-md sm:px-7">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-8 lg:gap-12">
                        <a
                            href="#hero"
                            aria-label="CutPlan Beranda"
                            tabIndex={visible ? 0 : -1}
                            className="focus:outline-none"
                        >
                            <CutPlanLogo variant="on-light" size="md" />
                        </a>

                        <nav
                            aria-label="Navigasi cepat"
                            className="hidden items-center gap-8 md:flex"
                        >
                            {NAV_LINKS.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    tabIndex={visible ? 0 : -1}
                                    className="text-base leading-relaxed font-medium tracking-wide text-[#252525]/80 transition-colors hover:text-[#DD3910]"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </nav>
                    </div>

                    <div className="flex items-center gap-3">
                        <a
                            href="/login"
                            tabIndex={visible ? 0 : -1}
                            className="rounded-[2px] bg-[#DD3910] px-5 py-2 text-base font-semibold text-white transition-colors hover:bg-[#B82D0B]"
                        >
                            Masuk
                        </a>

                        <button
                            type="button"
                            tabIndex={visible ? 0 : -1}
                            onClick={() => setMobileOpen((prev) => !prev)}
                            aria-expanded={mobileOpen}
                            aria-label="Buka menu navigasi"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#252525]/20 text-[#252525] md:hidden"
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
                        aria-label="Navigasi cepat seluler"
                        className="mt-2.5 border-t border-[#252525]/10 pt-2.5 md:hidden"
                    >
                        <div className="flex flex-col gap-2">
                            {NAV_LINKS.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="py-1 text-base font-medium text-[#252525]/85 hover:text-[#DD3910]"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </div>
                    </nav>
                )}
            </div>
        </div>
    );
}
