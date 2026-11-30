import type { ReactNode } from 'react';

interface PartnerBrand {
    name: string;
    mark: ReactNode;
}

const PARTNER_BRANDS: PartnerBrand[] = [
    {
        name: 'UNIQLO',
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <rect
                    x="4"
                    y="4"
                    width="16"
                    height="16"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                />
                <path
                    d="M9 9V13.5C9 14.9 10.1 16 12 16C13.9 16 15 14.9 15 13.5V9"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                />
            </svg>
        ),
    },
    {
        name: 'PATAGONIA',
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M4 17L9.5 8L13.5 13L16.5 9.5L20 17H4Z"
                    fill="#FFFFFF"
                />
            </svg>
        ),
    },
    {
        name: 'CARHARTT',
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M16 8.5C14.8 7.2 13 6.5 11 6.8C8 7.2 6 9.6 6 12.5C6 15.5 8.2 17.8 11.4 17.8C13.4 17.8 15 17 16.2 15.6"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="square"
                />
            </svg>
        ),
    },
    {
        name: 'ZARA',
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M6 7H18L6 17H18"
                    stroke="#FFFFFF"
                    strokeWidth="2.3"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                />
            </svg>
        ),
    },
    {
        name: "LEVI'S",
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M5 7H19L17 16.5L12 14.5L7 16.5L5 7Z"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinejoin="miter"
                />
            </svg>
        ),
    },
    {
        name: 'MUJI',
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M5 17V7L12 13L19 7V17"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                    strokeLinejoin="miter"
                />
            </svg>
        ),
    },
    {
        name: "ARC'TERYX",
        mark: (
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                    d="M12 5L18.5 18H14.5L12 12.5L9.5 18H5.5L12 5Z"
                    fill="#FFFFFF"
                />
            </svg>
        ),
    },
];

function BrandTrack({ hidden = false }: { hidden?: boolean }) {
    return (
        <div className="flex shrink-0 items-center" aria-hidden={hidden}>
            {PARTNER_BRANDS.map((brand) => (
                <div key={brand.name} className="flex items-center">
                    <div className="flex items-center gap-3.5 px-12 py-5 sm:gap-4 sm:px-16 sm:py-6 lg:px-20">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#DD3910] sm:h-7 sm:w-7">
                            {brand.mark}
                        </span>
                        <span className="font-sans text-sm font-extrabold tracking-[0.18em] whitespace-nowrap text-white/95 uppercase sm:text-base">
                            {brand.name}
                        </span>
                    </div>
                    <span
                        className="h-9 w-px shrink-0 bg-white/20"
                        aria-hidden="true"
                    />
                </div>
            ))}
        </div>
    );
}

const SHARP_MASK =
    'linear-gradient(to right, transparent 0%, transparent 5%, rgba(0,0,0,0.4) 9%, black 14%, black 86%, rgba(0,0,0,0.4) 91%, transparent 95%, transparent 100%)';

const BLUR_MIST_MASK =
    'linear-gradient(to right, transparent 0%, transparent 1.5%, rgba(0,0,0,0.5) 5%, rgba(0,0,0,0.85) 9%, rgba(0,0,0,0.35) 13%, transparent 17%, transparent 83%, rgba(0,0,0,0.35) 87%, rgba(0,0,0,0.85) 91%, rgba(0,0,0,0.5) 95%, transparent 98.5%, transparent 100%)';

export function CompanyMarquee() {
    return (
        <div className="mx-auto w-[94%] py-1 sm:w-[80%] lg:w-[72%]">
            <svg width="0" height="0" className="absolute" aria-hidden="true">
                <defs>
                    <clipPath
                        id="cutplan-marquee-concave"
                        clipPathUnits="objectBoundingBox"
                    >
                        <path d="M 0,0 Q 0.5,0.20 1,0 L 1,1 Q 0.5,0.80 0,1 Z" />
                    </clipPath>
                </defs>
            </svg>

            <div
                aria-label="Perusahaan fashion yang menggunakan CutPlan"
                style={{
                    clipPath: 'url(#cutplan-marquee-concave)',
                    WebkitClipPath: 'url(#cutplan-marquee-concave)',
                    background:
                        'radial-gradient(ellipse 76% 70% at 50% 50%, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.012) 64%, transparent 94%)',
                }}
                className="group relative overflow-hidden py-5 sm:py-6"
            >
                {/* Blurred mist layer: smoothly reveals genuine blur as brands approach either side */}
                <div
                    aria-hidden="true"
                    style={{
                        maskImage: BLUR_MIST_MASK,
                        WebkitMaskImage: BLUR_MIST_MASK,
                    }}
                    className="pointer-events-none absolute inset-0 z-0 flex items-center"
                >
                    <div className="flex w-max animate-[cutplan-marquee_34s_linear_infinite] items-center blur-[7px] group-hover:[animation-play-state:paused]">
                        <BrandTrack hidden />
                        <BrandTrack hidden />
                    </div>
                </div>

                {/* Crisp center layer: fades smoothly into the blurred mist before reaching the edges */}
                <div
                    style={{
                        maskImage: SHARP_MASK,
                        WebkitMaskImage: SHARP_MASK,
                    }}
                    className="relative z-10"
                >
                    <div className="flex w-max animate-[cutplan-marquee_34s_linear_infinite] items-center group-hover:[animation-play-state:paused]">
                        <BrandTrack />
                        <BrandTrack hidden />
                    </div>
                </div>
            </div>
        </div>
    );
}
