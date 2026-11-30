import { CrossMark } from './CutPlanLogo';

export function ClosingCTA() {
    return (
        <section id="cta" className="relative bg-[#F3F1E9] pt-8 pb-20 lg:pb-28">
            <div className="w-full sm:w-[70%] lg:w-[48%]">
                <div className="w-full bg-[#DD3910] px-5 py-3 sm:px-10 sm:py-4 lg:px-16">
                    <p className="text-right font-display text-6xl leading-relaxed tracking-[0.02em] text-white uppercase sm:text-8xl lg:text-[104px]">
                        MAKE IT PERFECT PLAN
                    </p>
                </div>
            </div>

            <div className="relative mx-auto max-w-4xl px-5 pt-20 pb-8 text-center sm:px-8 lg:pt-24">
                <div
                    className="pointer-events-none absolute top-14 left-6 hidden h-28 w-16 border-b border-l border-[#DD3910]/60 sm:block"
                    aria-hidden="true"
                />
                <CrossMark className="pointer-events-none absolute top-28 left-20 hidden h-3 w-3 rotate-[22deg] sm:block" />

                <div className="relative inline-block">
                    <h2 className="font-sans text-4xl leading-snug font-bold tracking-tight text-[#252525] sm:text-5xl lg:text-[52px]">
                        Let&rsquo;s Make Every Fabric
                        <br />
                        Count
                    </h2>
                    <CrossMark className="absolute -top-2 -right-11 h-7 w-7 rotate-[38deg]" />
                </div>

                <CrossMark className="pointer-events-none absolute right-14 bottom-10 hidden h-4 w-4 rotate-[72deg] opacity-85 sm:block" />

                <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-[#6E6B64]">
                    Mulai rancang susunan pola kain Anda secara terstruktur dan
                    rasakan alur persiapan pemotongan yang jauh lebih efisien.
                </p>

                <div className="mt-7">
                    <a
                        href="/login"
                        className="inline-flex items-center justify-center rounded-[2px] bg-[#DD3910] px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#B82D0B] sm:text-base"
                    >
                        Build Your Project
                    </a>
                </div>
            </div>
        </section>
    );
}
