import { CrossMark } from './CutPlanLogo';

interface FeatureItem {
    id: string;
    title: string;
    position: 'top' | 'bottom';
    variant: 'light' | 'dark';
}

const FEATURES: FeatureItem[] = [
    {
        id: 'cut',
        title: 'Make the Most Out of Every Fabric Piece',
        position: 'top',
        variant: 'light',
    },
    {
        id: 'ai',
        title: 'Design Smarter Fabric Layouts With AI Technology',
        position: 'bottom',
        variant: 'dark',
    },
    {
        id: 'waste',
        title: 'Minimize Fabric Waste Through Better Planning',
        position: 'top',
        variant: 'light',
    },
    {
        id: 'efficient',
        title: 'Make Fabric Planning Easier and More Efficient',
        position: 'bottom',
        variant: 'dark',
    },
];

function FeatureNodeIcon({
    id,
    variant,
}: {
    id: FeatureItem['id'];
    variant: FeatureItem['variant'];
}) {
    const strokeClass = variant === 'light' ? 'text-[#252525]' : 'text-white';

    if (id === 'cut') {
        return (
            <svg
                viewBox="0 0 20 20"
                fill="none"
                className={`h-4 w-4 ${strokeClass}`}
                aria-hidden="true"
            >
                <circle
                    cx="6"
                    cy="6"
                    r="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <circle
                    cx="6"
                    cy="14"
                    r="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M7.6 7.3L16 14M7.6 12.7L16 6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    if (id === 'ai') {
        return (
            <svg
                viewBox="0 0 20 20"
                fill="none"
                className={`h-4 w-4 ${strokeClass}`}
                aria-hidden="true"
            >
                <path
                    d="M10 3L11.3 7.2L15.5 8.5L11.3 9.8L10 14L8.7 9.8L4.5 8.5L8.7 7.2L10 3Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                />
                <path
                    d="M15.5 13.5L16.1 15.4L18 16L16.1 16.6L15.5 18.5L14.9 16.6L13 16L14.9 15.4L15.5 13.5Z"
                    fill="currentColor"
                />
            </svg>
        );
    }

    if (id === 'waste') {
        return (
            <svg
                viewBox="0 0 20 20"
                fill="none"
                className={`h-4 w-4 ${strokeClass}`}
                aria-hidden="true"
            >
                <path
                    d="M4.5 4.5L8.5 8.5M8.5 8.5H5.5M8.5 8.5V5.5M15.5 4.5L11.5 8.5M11.5 8.5H14.5M11.5 8.5V5.5M4.5 15.5L8.5 11.5M8.5 11.5H5.5M8.5 11.5V14.5M15.5 15.5L11.5 11.5M11.5 11.5H14.5M11.5 11.5V14.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            className={`h-4 w-4 ${strokeClass}`}
            aria-hidden="true"
        >
            <rect
                x="4"
                y="4"
                width="5"
                height="5"
                stroke="currentColor"
                strokeWidth="1.4"
            />
            <rect
                x="11"
                y="4"
                width="5"
                height="5"
                stroke="currentColor"
                strokeWidth="1.4"
            />
            <rect
                x="4"
                y="11"
                width="5"
                height="5"
                stroke="currentColor"
                strokeWidth="1.4"
            />
            <rect
                x="11"
                y="11"
                width="5"
                height="5"
                stroke="currentColor"
                strokeWidth="1.4"
            />
        </svg>
    );
}

function NodeBadge({
    id,
    variant,
}: {
    id: FeatureItem['id'];
    variant: FeatureItem['variant'];
}) {
    return (
        <span
            className={`relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border-[3px] ${
                variant === 'light'
                    ? 'border-[#DD3910] bg-[#F5F3EC] ring-2 ring-[#F5F3EC]'
                    : 'border-[#DD3910] bg-[#1D1C1A] ring-2 ring-[#1D1C1A]'
            }`}
        >
            <FeatureNodeIcon id={id} variant={variant} />
        </span>
    );
}

function FeatureCard({ feature }: { feature: FeatureItem }) {
    return (
        <article className="w-full rounded-[14px] bg-[#F5F3EC] px-6 py-6 text-left">
            <h3 className="font-sans text-base leading-snug font-bold text-[#1D1C1A] sm:text-lg">
                {feature.title}
            </h3>

            <div className="mt-4">
                <a
                    href="#simulasi"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#DD3910] transition-colors hover:text-[#A62A0C] sm:text-sm"
                >
                    <span>See More</span>
                    <span aria-hidden="true">&rarr;</span>
                </a>
            </div>
        </article>
    );
}

export function FeaturesSection() {
    return (
        <section
            id="keunggulan"
            className="relative overflow-hidden bg-[#DD3910] py-20 lg:py-28"
        >
            {/* Varied flyer accents placed across the section */}
            <CrossMark className="pointer-events-none absolute top-10 left-[44%] h-3.5 w-3.5 rotate-[18deg] opacity-85 brightness-0 invert" />
            <CrossMark className="pointer-events-none absolute top-28 right-8 h-7 w-7 rotate-[42deg] opacity-35 brightness-0 invert sm:right-14" />
            <CrossMark className="pointer-events-none absolute bottom-14 left-8 hidden h-5 w-5 rotate-[64deg] opacity-65 brightness-0 invert sm:block" />
            <CrossMark className="pointer-events-none absolute right-[28%] bottom-10 hidden h-3 w-3 rotate-[12deg] opacity-75 brightness-0 invert lg:block" />

            <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
                {/* Top Header */}
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
                    <div>
                        <h2 className="font-sans text-4xl leading-[1.08] font-bold tracking-tight text-white sm:text-5xl lg:text-[54px]">
                            What Makes Us
                            <br />
                            <span className="text-[#1D1C1A]">Different?</span>
                        </h2>
                    </div>

                    <p className="max-w-xs text-sm leading-relaxed text-white/90 sm:max-w-sm sm:text-base md:pt-2 md:text-right">
                        Menjadikan cara yang lebih praktis untuk mengelola kain,
                        menyusun pola, dan memaksimalkan setiap proses kreatif.
                    </p>
                </div>

                {/* Desktop Staggered Wave Timeline */}
                <div className="mt-16 hidden lg:mt-20 lg:block">
                    {/* Top Row: Cards 1 & 3 */}
                    <div className="grid grid-cols-4 items-end">
                        {FEATURES.map((feature) => (
                            <div key={`top-${feature.id}`} className="px-3.5">
                                {feature.position === 'top' && (
                                    <FeatureCard feature={feature} />
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Middle Wave Band: Dashed sinusoidal path + 4 aligned circular nodes */}
                    <div className="relative my-2 h-[156px] w-full">
                        <svg
                            viewBox="0 0 1200 156"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                        >
                            <path
                                d="M -320 84 C -140 84, 30 26, 150 26 C 280 26, 320 130, 450 130 C 580 130, 620 26, 750 26 C 880 26, 920 130, 1050 130 C 1180 130, 1340 76, 1520 76"
                                fill="none"
                                stroke="#FFFFFF"
                                strokeOpacity="0.88"
                                strokeWidth="2.2"
                                strokeDasharray="6 6"
                            />
                        </svg>

                        <div className="relative z-10 grid h-full grid-cols-4">
                            {FEATURES.map((feature) => (
                                <div
                                    key={`node-${feature.id}`}
                                    className={`flex justify-center px-3.5 ${
                                        feature.position === 'top'
                                            ? 'items-start pt-[6px]'
                                            : 'items-end pb-[6px]'
                                    }`}
                                >
                                    <NodeBadge
                                        id={feature.id}
                                        variant={feature.variant}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom Row: Cards 2 & 4 */}
                    <div className="grid grid-cols-4 items-start">
                        {FEATURES.map((feature) => (
                            <div key={`bot-${feature.id}`} className="px-3.5">
                                {feature.position === 'bottom' && (
                                    <FeatureCard feature={feature} />
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Mobile & Tablet Clean Grid */}
                <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:hidden">
                    {FEATURES.map((feature) => (
                        <div
                            key={feature.id}
                            className="flex flex-col items-start gap-3"
                        >
                            <NodeBadge
                                id={feature.id}
                                variant={feature.variant}
                            />
                            <FeatureCard feature={feature} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
