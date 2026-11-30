import { useState } from 'react';
import { CrossMark } from './CutPlanLogo';

interface TestimonialItem {
    id: string;
    quote: string;
    company: string;
    field: string;
    city: string;
    logoSrc: string;
    imageSrc: string;
    imageAlt: string;
}

const TESTIMONIALS: TestimonialItem[] = [
    {
        id: 'atelier-lokal',
        quote: 'CutPlan sangat membantu tim kami menyusun penempatan pola di atas kain dengan cepat, lebih rapi, dan meminimalkan sisa bahan yang terbuang di setiap batch produksi.',
        company: 'Atelier Lokal',
        field: 'Produksi Kemeja & Linen',
        city: 'Bandung',
        logoSrc: '/Company1.png',
        imageSrc: '/companyPic1.png',
        imageAlt:
            'Pembuat pola garmen bekerja di meja potong kain Atelier Lokal',
    },
    {
        id: 'karya-konveksi',
        quote: 'Sebelum masuk meja potong, seluruh tim bisa memeriksa tata letak pola dan jarak antar potongan secara visual. Alur persiapan kami jauh lebih terukur dan konsisten.',
        company: 'Karya Konveksi',
        field: 'Outerwear & Workwear',
        city: 'Yogyakarta',
        logoSrc: '/Company1.png',
        imageSrc: '/images/creator-workshop.jpg',
        imageAlt: 'Desainer garmen menata pola kertas di atas kain workshop',
    },
    {
        id: 'surya-garment',
        quote: 'Dengan tampilan kanvas yang bersih, penjahit maupun supervisor produksi langsung paham pembagian gulungan kain tanpa perlu mengulang sketsa manual berkali-kali.',
        company: 'Surya Garment Lab',
        field: 'Tailored Trousers & Uniform',
        city: 'Jakarta',
        logoSrc: '/Company1.png',
        imageSrc: '/bgSign.png',
        imageAlt: 'Meja potong pola pakaian di studio Surya Garment Lab',
    },
];

type SlideDirection = 'next' | 'prev' | null;

export function TestimonialSection() {
    const [activeIndex, setActiveIndex] = useState(0);
    const [direction, setDirection] = useState<SlideDirection>(null);
    const [animTick, setAnimTick] = useState(0);

    const active = TESTIMONIALS[activeIndex] ?? TESTIMONIALS[0];

    const triggerStep = (dir: 'next' | 'prev', nextIdx?: number) => {
        setDirection(dir);
        setAnimTick((t) => t + 1);
        setActiveIndex((prev) => {
            if (typeof nextIdx === 'number') {
                return nextIdx;
            }
            return dir === 'next'
                ? (prev + 1) % TESTIMONIALS.length
                : (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length;
        });
    };

    return (
        <section id="testimoni" className="bg-[#F3F1E9] py-20 lg:py-28">
            <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
                {/* Top Header & Metrics Row */}
                <div className="flex flex-col justify-between gap-8 border-b border-[#DFDACF] pb-8 lg:flex-row lg:items-end">
                    <div>
                        <div className="relative inline-block">
                            <CrossMark className="absolute -top-4 -right-7 h-4 w-4 rotate-[58deg]" />
                            <h2 className="font-sans text-4xl font-bold tracking-tight text-[#252525] sm:text-5xl">
                                Trusted by Creators
                            </h2>
                        </div>
                        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#6E6B64]">
                            CutPlan dirancang untuk membantu penjahit
                            independen, workshop konveksi, dan brand pakaian
                            menata rencana pemakaian kain secara lebih
                            terstruktur.
                        </p>
                    </div>

                    <div className="flex items-center gap-8 sm:gap-12">
                        <div>
                            <p className="font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#252525] sm:text-5xl">
                                192+
                            </p>
                            <p className="mt-1.5 text-sm text-[#6E6B64] sm:text-base">
                                Active Companies
                            </p>
                        </div>
                        <span
                            className="h-10 w-px bg-[#DFDACF]"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-display text-4xl leading-none font-normal tracking-[0.02em] text-[#DD3910] sm:text-5xl">
                                1.46K+
                            </p>
                            <p className="mt-1.5 text-sm text-[#6E6B64] sm:text-base">
                                Projects Created
                            </p>
                        </div>
                    </div>
                </div>

                {/* Editorial Split Showcase */}
                <div className="mt-10 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
                    {/* Left: Quote Text, Company Profile, and Centered Pagination */}
                    <div className="flex flex-col justify-between lg:col-span-7">
                        <div>
                            <blockquote className="font-sans text-xl leading-[1.5] font-medium text-[#252525] sm:text-2xl lg:text-[26px]">
                                {active.quote}
                            </blockquote>

                            <div className="mt-8 flex items-center gap-3.5">
                                <img
                                    src={active.logoSrc}
                                    alt={`Logo ${active.company}`}
                                    className="h-11 w-11 shrink-0 rounded-[2px] border border-[#DFDACF] bg-white object-contain p-1.5"
                                />
                                <div>
                                    <p className="text-base font-bold text-[#252525] sm:text-lg">
                                        {active.company}
                                    </p>
                                    <p className="mt-0.5 text-sm text-[#6E6B64] sm:text-base">
                                        {active.field}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Centered Square Infinite Pagination inside Quote column */}
                        <div className="mt-8 flex justify-center">
                            <div
                                className="inline-flex items-center gap-5"
                                role="navigation"
                                aria-label="Navigasi testimoni"
                            >
                                <button
                                    type="button"
                                    onClick={() => triggerStep('prev')}
                                    aria-label="Testimoni sebelumnya"
                                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] text-[#252525]/70 transition-colors hover:bg-white hover:text-[#DD3910]"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        className="h-6 w-6"
                                        aria-hidden="true"
                                    >
                                        <path d="M15.41 16.09l-4.58-4.59 4.58-4.59L14 5.5l-6 6 6 6z" />
                                    </svg>
                                </button>

                                <div
                                    key={animTick}
                                    className="relative flex h-8 w-[140px] items-center justify-center overflow-hidden"
                                >
                                    <div
                                        className={`flex items-center ${
                                            direction === 'next'
                                                ? 'animate-[cutplan-dots-shift-next_360ms_cubic-bezier(0.22,1,0.36,1)]'
                                                : direction === 'prev'
                                                  ? 'animate-[cutplan-dots-shift-prev_360ms_cubic-bezier(0.22,1,0.36,1)]'
                                                  : ''
                                        }`}
                                    >
                                        {[-2, -1, 0, 1, 2].map((slot) => {
                                            const isCenter = slot === 0;
                                            const isOuter =
                                                Math.abs(slot) === 2;
                                            const targetIdx =
                                                (activeIndex +
                                                    slot +
                                                    TESTIMONIALS.length * 2) %
                                                TESTIMONIALS.length;
                                            return (
                                                <button
                                                    key={slot}
                                                    type="button"
                                                    onClick={() =>
                                                        slot !== 0 &&
                                                        triggerStep(
                                                            slot > 0
                                                                ? 'next'
                                                                : 'prev',
                                                            targetIdx,
                                                        )
                                                    }
                                                    aria-label={`Pilih testimoni ${targetIdx + 1}`}
                                                    className="relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center"
                                                >
                                                    <span
                                                        className={`block rounded-[2px] transition-all duration-300 ${
                                                            isOuter
                                                                ? 'h-1.5 w-1.5 bg-[#252525]/25'
                                                                : 'h-2.5 w-2.5 bg-[#252525]/35 hover:bg-[#252525]/60'
                                                        }`}
                                                    />
                                                    {isCenter && (
                                                        <span
                                                            aria-hidden="true"
                                                            className={`pointer-events-none absolute inset-0 flex items-center justify-center ${
                                                                direction ===
                                                                'next'
                                                                    ? 'origin-[0_50%] animate-[cutplan-dot-arc-next_380ms_cubic-bezier(0.22,1,0.36,1)]'
                                                                    : direction ===
                                                                        'prev'
                                                                      ? 'origin-[100%_50%] animate-[cutplan-dot-arc-prev_380ms_cubic-bezier(0.22,1,0.36,1)]'
                                                                      : ''
                                                            }`}
                                                        >
                                                            <span className="h-3.5 w-3.5 rounded-[2px] bg-[#DD3910]" />
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => triggerStep('next')}
                                    aria-label="Testimoni berikutnya"
                                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] text-[#252525]/70 transition-colors hover:bg-white hover:text-[#DD3910]"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        className="h-6 w-6"
                                        aria-hidden="true"
                                    >
                                        <path d="M8.59 16.34l4.58-4.59-4.58-4.59L10 5.75l6 6-6 6z" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right: Workshop Visual Frame with small City Box at bottom-right */}
                    <div className="lg:col-span-5">
                        <div className="relative h-full min-h-[280px] overflow-hidden rounded-[4px] border border-[#DFDACF] bg-[#1D1C1A] sm:min-h-[340px]">
                            <img
                                src={active.imageSrc}
                                alt={active.imageAlt}
                                className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
                            />
                            <div
                                className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                                aria-hidden="true"
                            />
                            <div className="relative z-10 flex h-full items-end justify-end p-4">
                                <span className="inline-block rounded-[2px] border border-[#DFDACF] bg-[#F3F1E9] px-3 py-1.5 text-[11px] font-bold tracking-[0.12em] text-[#252525] uppercase">
                                    {active.city}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
