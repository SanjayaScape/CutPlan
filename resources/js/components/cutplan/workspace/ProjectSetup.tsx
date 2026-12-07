import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { CutPlanLogo } from '../CutPlanLogo';
import { WORKSPACE_CATEGORIES } from './catalog';
import { FabricConfiguration } from './FabricConfiguration';
import { GarmentSelection } from './GarmentSelection';
import type {
    FabricConfig,
    GarmentCategory,
    GarmentCategoryId,
    GarmentVariant,
} from './types';

const CUSTOM_CATEGORY: GarmentCategory = {
    id: 'custom',
    number: '05',
    name: 'Custom',
    subtitle: 'Your custom garment patterns',
    previewPath:
        'M8 6 L16 4 L22 9 L28 4 L36 6 L40 18 L34 20 L34 42 L10 42 L10 20 L4 18 Z',
    variants: [],
};

interface ProjectSetupProps {
    initialConfig: FabricConfig;
    initialCategory?: GarmentCategoryId;
    initialSelectedCounts: Record<string, number>;
    onComplete: (
        config: FabricConfig,
        selectedCounts: Record<string, number>,
        variants: GarmentVariant[],
    ) => void;
}

export function ProjectSetup({
    initialConfig,
    initialCategory = 'shirts',
    initialSelectedCounts,
    onComplete,
}: ProjectSetupProps) {
    const [step, setStep] = useState<1 | 2>(1);
    const [config, setConfig] = useState<FabricConfig>(initialConfig);
    const [categories, setCategories] = useState<GarmentCategory[]>(() => [
        ...WORKSPACE_CATEGORIES,
        CUSTOM_CATEGORY,
    ]);
    const [selectedCounts, setSelectedCounts] = useState<
        Record<string, number>
    >(initialSelectedCounts);

    const handleCreateVariant = (variant: GarmentVariant) => {
        setCategories((prev) =>
            prev.map((cat) =>
                cat.id === variant.categoryId
                    ? { ...cat, variants: [...cat.variants, variant] }
                    : cat,
            ),
        );
    };

    const handleUpdateVariant = (updated: GarmentVariant) => {
        setCategories((prev) =>
            prev.map((cat) =>
                cat.id === updated.categoryId
                    ? {
                          ...cat,
                          variants: cat.variants.map((v) =>
                              v.id === updated.id ? updated : v,
                          ),
                      }
                    : cat,
            ),
        );
    };

    return (
        <div className="min-h-screen bg-[#F3F1E9] text-[#252525]">
            <header className="border-b border-[#DFDACF] bg-[#FAF8F2]">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
                    <Link
                        href="/"
                        aria-label="CutPlan Home"
                        className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-[#DD3910] focus-visible:outline-none"
                    >
                        <CutPlanLogo variant="on-light" size="sm" />
                    </Link>

                    {step === 1 ? (
                        <Link
                            href="/dashboard"
                            className="text-xs font-semibold text-[#6E6B64] transition-colors hover:text-[#DD3910] sm:text-sm"
                        >
                            &larr; Back to Projects
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="cursor-pointer text-xs font-semibold text-[#6E6B64] transition-colors hover:text-[#DD3910] sm:text-sm"
                        >
                            &larr; Back to Fabric Setup
                        </button>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
                {step === 1 ? (
                    <FabricConfiguration
                        config={config}
                        onChange={setConfig}
                        onContinue={() => setStep(2)}
                    />
                ) : (
                    <GarmentSelection
                        categories={categories}
                        initialCategory={initialCategory}
                        selectedCounts={selectedCounts}
                        onChangeCounts={setSelectedCounts}
                        onCreateVariant={handleCreateVariant}
                        onUpdateVariant={handleUpdateVariant}
                        onBack={() => setStep(1)}
                        onStartWorkspace={() =>
                            onComplete(
                                {
                                    ...config,
                                    projectName:
                                        config.projectName.trim() ||
                                        'Untitled Cutting Plan',
                                },
                                selectedCounts,
                                categories.flatMap((cat) => cat.variants),
                            )
                        }
                    />
                )}
            </main>
        </div>
    );
}
