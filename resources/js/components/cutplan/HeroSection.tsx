import { CompanyMarquee } from './CompanyMarquee';
import { Navbar } from './Navbar';

export function HeroSection() {
    return (
        <section
            id="hero"
            className="relative w-full overflow-x-clip bg-[#1D1C1A]"
        >
            <img
                src="/bgHero.png"
                alt="Meja potong kain dan rak garmen di workshop produksi pakaian"
                className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
                className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/75"
                aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col">
                <Navbar />

                <div className="w-full px-3 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:px-10 lg:pt-8 lg:pb-10">
                    <div className="mb-4 flex w-full items-center justify-between gap-4 sm:mb-5">
                        <div className="flex items-center gap-4 sm:gap-6">
                            <span className="text-xs font-medium tracking-[0.26em] text-white/85 uppercase sm:text-sm">
                                GARMENT LAYOUT TOOL
                            </span>
                            <span
                                className="hidden h-px w-20 bg-white/40 sm:inline-block lg:w-32"
                                aria-hidden="true"
                            />
                        </div>

                        <div className="flex items-center gap-4 sm:gap-6">
                            <span
                                className="hidden h-px w-20 bg-white/40 sm:inline-block lg:w-32"
                                aria-hidden="true"
                            />
                            <span className="text-xs font-medium tracking-[0.26em] text-white/85 uppercase sm:text-sm">
                                FABRIC OPTIMIZATION
                            </span>
                        </div>
                    </div>

                    <h1 className="sr-only">CUTPLANNER</h1>
                    <svg
                        viewBox="0 0 1200 215"
                        className="block h-auto w-full select-none"
                        aria-hidden="true"
                    >
                        <defs>
                            <filter
                                id="cutplanner-text-blur"
                                x="-10%"
                                y="-10%"
                                width="120%"
                                height="120%"
                            >
                                <feGaussianBlur stdDeviation="2.5" />
                            </filter>
                            <clipPath id="cutplanner-text-clip">
                                <text
                                    x="600"
                                    y="196"
                                    textAnchor="middle"
                                    fontFamily="'Bebas Neue', sans-serif"
                                    fontSize="255"
                                    letterSpacing="4"
                                >
                                    CUTPLANNER
                                </text>
                            </clipPath>
                        </defs>

                        <g clipPath="url(#cutplanner-text-clip)">
                            <image
                                href="/bgHero.png"
                                x="-40"
                                y="-60"
                                width="1280"
                                height="720"
                                preserveAspectRatio="xMidYMid slice"
                                filter="url(#cutplanner-text-blur)"
                            />
                            <rect
                                x="0"
                                y="0"
                                width="1200"
                                height="215"
                                fill="rgba(255, 255, 255, 0.14)"
                            />
                        </g>

                        <text
                            x="600"
                            y="196"
                            textAnchor="middle"
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.28)"
                            strokeWidth="1.2"
                            fontFamily="'Bebas Neue', sans-serif"
                            fontSize="255"
                            letterSpacing="4"
                        >
                            CUTPLANNER
                        </text>
                    </svg>
                </div>

                <div className="pt-2 pb-4 sm:pt-3 sm:pb-6">
                    <CompanyMarquee />
                </div>

                <div className="mt-6 flex w-full flex-col justify-between gap-6 pt-4 sm:mt-10 sm:flex-row sm:items-end sm:pt-8 lg:mt-12">
                    <div className="px-5 pb-2 sm:px-8 sm:pb-6 lg:px-10">
                        <div className="flex items-stretch gap-4 sm:gap-5">
                            <span
                                className="w-[3px] shrink-0 bg-[#DD3910]"
                                aria-hidden="true"
                            />
                            <p className="max-w-sm text-left text-sm leading-relaxed text-white/90 sm:max-w-md sm:text-base">
                                Susun tata letak pola garmen secara lebih rapi,
                                hemat penggunaan bahan, dan siapkan rencana
                                potong yang terukur sebelum masuk meja produksi.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-stretch self-end">
                        <a
                            href="/login"
                            className="inline-flex items-center px-5 py-3.5 text-sm font-medium text-white/95 transition-colors hover:bg-black/30 sm:px-7 sm:text-base"
                        >
                            See Our Work
                        </a>
                        <a
                            href="/login"
                            className="inline-flex items-center gap-2.5 bg-[#F3F1E9] px-5 py-3.5 text-sm font-semibold text-[#DD3910] transition-colors hover:bg-white sm:px-7 sm:text-base"
                        >
                            <span>Start Your Project</span>
                            <img
                                src="/add.png"
                                alt=""
                                aria-hidden="true"
                                className="h-4 w-4 object-contain"
                            />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
