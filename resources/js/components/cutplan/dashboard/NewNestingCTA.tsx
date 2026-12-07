export function NewNestingCTA() {
    return (
        <section
            aria-labelledby="start-nesting-heading"
            className="relative overflow-hidden rounded-[4px] bg-[#DD3910] px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-12 lg:py-11"
        >
            {/* Subtle fabric-grid & pattern cut-line motif */}
            <svg
                aria-hidden="true"
                viewBox="0 0 600 260"
                preserveAspectRatio="xMidYMid slice"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
            >
                <defs>
                    <pattern
                        id="cutplan-cta-grid"
                        width="32"
                        height="32"
                        patternUnits="userSpaceOnUse"
                    >
                        <path
                            d="M 32 0 L 0 0 0 32"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="0.7"
                        />
                    </pattern>
                </defs>
                <rect width="600" height="260" fill="url(#cutplan-cta-grid)" />
                <path
                    d="M 425 22 L 548 22 L 560 95 L 538 232 L 435 232 L 414 95 Z"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                    strokeDasharray="6 4"
                />
                <path
                    d="M 320 140 C 350 105, 390 105, 405 140 L 395 235 L 330 235 Z"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeDasharray="5 4"
                />
            </svg>

            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-xl">
                    <p className="text-xs font-semibold tracking-[0.16em] text-white/85 uppercase">
                        Start Something New
                    </p>
                    <h2
                        id="start-nesting-heading"
                        className="mt-2 font-display text-4xl leading-[0.95] font-normal tracking-[0.02em] text-white uppercase sm:text-5xl lg:text-[54px]"
                    >
                        Make every fabric count.
                    </h2>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/90">
                        Start a new layout and find the best way to arrange your
                        garment patterns.
                    </p>
                </div>

                <div className="shrink-0">
                    <a
                        href="/workspace"
                        className="inline-flex items-center justify-center gap-3 rounded-[2px] bg-[#F3F1E9] px-7 py-3.5 text-sm font-semibold tracking-wide text-[#DD3910] transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#DD3910] focus-visible:outline-none"
                    >
                        <span>Start New Project</span>
                        <img
                            src="/add.png"
                            alt=""
                            aria-hidden="true"
                            className="h-3.5 w-3.5 object-contain"
                        />
                    </a>
                </div>
            </div>
        </section>
    );
}
