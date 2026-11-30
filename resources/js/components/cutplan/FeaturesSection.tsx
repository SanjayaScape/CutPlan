import { CrossMark } from './CutPlanLogo';

interface FeatureItem {
    id: string;
    title: string;
    iconSrc: string;
}

const FEATURES: FeatureItem[] = [
    {
        id: '01',
        title: 'Make the Most Out of Every Fabric Piece',
        iconSrc: '/OutFabric.png',
    },
    {
        id: '02',
        title: 'Design Smarter Fabric Layouts With AI Technology',
        iconSrc: '/SmartAI.png',
    },
    {
        id: '03',
        title: 'Minimize Fabric Waste Through Better Planning',
        iconSrc: '/FabricWaste.png',
    },
    {
        id: '04',
        title: 'Make Fabric Planning Easier and More Efficient',
        iconSrc: '/EasierEfficient.png',
    },
];

export function FeaturesSection() {
    return (
        <section
            id="keunggulan"
            className="relative bg-[#F3F1E9] pt-16 pb-20 lg:pt-20 lg:pb-24"
        >
            <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
                <div className="mb-4 flex items-center">
                    <CrossMark className="h-6 w-6 rotate-[32deg]" />
                </div>

                <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                    <div className="relative inline-block">
                        <h2 className="font-sans text-4xl leading-snug font-bold tracking-tight text-[#252525] sm:text-5xl">
                            What Makes Us
                            <br />
                            Different?
                        </h2>
                        <CrossMark className="absolute -right-7 bottom-1.5 h-3 w-3 rotate-[64deg]" />
                    </div>

                    <div className="relative pt-1">
                        <p className="max-w-md text-base leading-relaxed text-[#6E6B64] md:text-right">
                            Menjadikan cara yang lebih praktis untuk mengelola
                            kain, menyusun pola, dan memaksimalkan setiap proses
                            kreatif.
                        </p>
                    </div>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {FEATURES.map((feature) => (
                        <article
                            key={feature.id}
                            className="flex min-h-[176px] flex-col justify-between rounded-[4px] border border-[#E5E1D6] bg-white p-6 transition-colors hover:border-[#D4CEC0]"
                        >
                            <div>
                                <div className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#DD3910] p-1.5">
                                    <img
                                        src={feature.iconSrc}
                                        alt=""
                                        aria-hidden="true"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                                <h3 className="mt-5 font-sans text-base leading-snug font-semibold text-[#252525]">
                                    {feature.title}
                                </h3>
                            </div>

                            <div className="mt-5 flex justify-end">
                                <a
                                    href="#simulasi"
                                    className="text-sm font-medium text-[#DD3910] hover:underline"
                                >
                                    See More
                                </a>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
