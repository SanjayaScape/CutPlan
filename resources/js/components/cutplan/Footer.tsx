import { CutPlanLogo } from './CutPlanLogo';

const NAV_LINKS = [
    { label: 'Keunggulan', href: '#keunggulan' },
    { label: 'Simulasi', href: '#simulasi' },
    { label: 'Testimoni', href: '#testimoni' },
];

const PLATFORM_LINKS = [
    { label: 'Masuk', href: '/login' },
    { label: 'Daftar Akun', href: '/register' },
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Workspace', href: '/workspace' },
];

const CAPABILITY_ITEMS = [
    'Pattern Nesting Layout',
    'Fabric Roll Planning',
    'Conflict & Spacing Check',
];

export function Footer() {
    return (
        <footer className="border-t border-[#2E2C28] bg-[#1D1C1A] text-white">
            <div className="mx-auto max-w-6xl px-5 pt-14 pb-10 sm:px-8 lg:px-10 lg:pt-16">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                    {/* Brand column */}
                    <div className="space-y-5 lg:col-span-5">
                        <div>
                            <a href="#hero" aria-label="CutPlan Beranda">
                                <CutPlanLogo variant="on-orange" size="md" />
                            </a>
                        </div>

                        <p className="max-w-sm text-base leading-relaxed text-white/75">
                            Platform perencanaan tata letak pola kain untuk
                            membantu studio garmen, konveksi, dan desainer
                            pakaian menyiapkan rencana potong yang terukur.
                        </p>

                        <div className="pt-1">
                            <a
                                href="/login"
                                className="inline-flex items-center gap-2.5 rounded-[2px] bg-[#DD3910] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B82D0B] sm:text-base"
                            >
                                <span>Mulai Project Baru</span>
                                <span aria-hidden="true">&rarr;</span>
                            </a>
                        </div>
                    </div>

                    {/* Columns */}
                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
                        <div>
                            <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase sm:text-sm">
                                Navigasi
                            </p>
                            <ul className="mt-4 space-y-3">
                                {NAV_LINKS.map((link) => (
                                    <li key={link.href}>
                                        <a
                                            href={link.href}
                                            className="text-sm font-medium text-white/75 transition-colors hover:text-white sm:text-base"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase sm:text-sm">
                                Platform
                            </p>
                            <ul className="mt-4 space-y-3">
                                {PLATFORM_LINKS.map((link) => (
                                    <li key={link.href}>
                                        <a
                                            href={link.href}
                                            className="text-sm font-medium text-white/75 transition-colors hover:text-white sm:text-base"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <p className="text-xs font-semibold tracking-[0.16em] text-[#DD3910] uppercase sm:text-sm">
                                Fokus Kerja
                            </p>
                            <ul className="mt-4 space-y-3">
                                {CAPABILITY_ITEMS.map((item) => (
                                    <li
                                        key={item}
                                        className="text-sm text-white/65 sm:text-base"
                                    >
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/12 pt-6 sm:flex-row sm:items-center">
                    <p className="text-sm text-white/60">
                        &copy; 2026 CutPlan. All rights reserved.
                    </p>

                    <div className="flex items-center gap-3 text-sm text-white/60">
                        <span
                            className="inline-block h-[2px] w-6 bg-[#DD3910]"
                            aria-hidden="true"
                        />
                        <span>Garment Layout &amp; Fabric Planning</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
