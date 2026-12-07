import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { WORKSPACE_CATEGORIES } from '../components/cutplan/workspace/catalog';
import { ProjectSetup } from '../components/cutplan/workspace/ProjectSetup';
import type {
    FabricConfig,
    GarmentCategoryId,
    GarmentVariant,
    TrayPieceItem,
    WorkspacePatternTemplate,
    WorkspacePiece,
} from '../components/cutplan/workspace/types';
import { toSvgUnits } from '../components/cutplan/workspace/units';
import {
    createWorkspacePiece,
    WorkspaceLayout,
} from '../components/cutplan/workspace/WorkspaceLayout';

function buildInitialWorkspaceItems(
    selectedCounts: Record<string, number>,
    config: FabricConfig,
    variants?: GarmentVariant[],
): { placed: WorkspacePiece[]; tray: TrayPieceItem[] } {
    const allVariants =
        variants ?? WORKSPACE_CATEGORIES.flatMap((cat) => cat.variants);
    const expandedTemplates: WorkspacePatternTemplate[] = [];

    for (const variant of allVariants) {
        const qty = selectedCounts[variant.id] ?? 0;
        for (let i = 0; i < qty; i++) {
            expandedTemplates.push(...variant.pieces);
        }
    }

    const canvasW = Math.max(120, toSvgUnits(config.length, config.unit));
    const canvasH = Math.max(90, toSvgUnits(config.width, config.unit));
    const margin = Math.max(10, toSvgUnits(config.edgeMargin, config.unit));
    const gap = Math.max(10, toSvgUnits(config.minSpacing, config.unit));

    const placed: WorkspacePiece[] = [];
    const trayMap = new Map<string, TrayPieceItem>();

    // Place up to 5 initial pieces neatly inside the canvas, and park remaining pieces in the Pattern Tray
    let cursorX = Math.round(margin + 6);
    let cursorY = Math.round(margin + 6);
    let rowHeight = 0;

    expandedTemplates.forEach((template, idx) => {
        const shouldPlaceOnCanvas = idx < 5;
        if (shouldPlaceOnCanvas) {
            if (
                cursorX + template.width > canvasW - margin &&
                cursorX > margin + 6
            ) {
                cursorX = Math.round(margin + 6);
                cursorY += Math.round(rowHeight + gap + 6);
                rowHeight = 0;
            }
            const clampedY = Math.min(
                cursorY,
                Math.max(
                    margin,
                    Math.round(canvasH - template.height - margin),
                ),
            );
            placed.push(createWorkspacePiece(template, cursorX, clampedY, 0));
            cursorX += Math.round(template.width + gap + 8);
            rowHeight = Math.max(rowHeight, template.height);
            return;
        }

        const existing = trayMap.get(template.id);
        if (existing) {
            existing.quantity += 1;
        } else {
            trayMap.set(template.id, {
                trayId: `tray-${template.id}-${idx}`,
                template,
                quantity: 1,
            });
        }
    });

    return {
        placed,
        tray: Array.from(trayMap.values()),
    };
}

function getInitialQueryParams(): {
    category: GarmentCategoryId;
    name: string;
    direct: boolean;
} {
    if (typeof window === 'undefined') {
        return {
            category: 'shirts',
            name: 'Untitled Cutting Plan',
            direct: false,
        };
    }
    const params = new URLSearchParams(window.location.search);
    const rawCat = params.get('category') ?? params.get('preset') ?? 'shirts';
    const validCategories: GarmentCategoryId[] = [
        'shirts',
        'trousers',
        'hoodies',
        'jackets',
        'custom',
    ];
    const category = validCategories.includes(rawCat as GarmentCategoryId)
        ? (rawCat as GarmentCategoryId)
        : 'shirts';
    const name = params.get('name')?.trim() || 'Untitled Cutting Plan';
    const direct = params.get('direct') === '1';
    return { category, name, direct };
}

export default function Workspace() {
    const query = useMemo(() => getInitialQueryParams(), []);

    const defaultVariantForCategory =
        WORKSPACE_CATEGORIES.find((c) => c.id === query.category)?.variants[0]
            .id ?? 'shirt-basic';

    const defaultConfig: FabricConfig = {
        projectName: query.name,
        width: 150,
        length: 240,
        unit: 'cm',
        edgeMargin: 2,
        minSpacing: 2,
    };

    const [started, setStarted] = useState(query.direct);
    const [activeConfig, setActiveConfig] =
        useState<FabricConfig>(defaultConfig);
    const [initialItems, setInitialItems] = useState<{
        placed: WorkspacePiece[];
        tray: TrayPieceItem[];
    }>(() =>
        buildInitialWorkspaceItems(
            { [defaultVariantForCategory]: 1 },
            defaultConfig,
        ),
    );

    const handleSetupComplete = (
        config: FabricConfig,
        selectedCounts: Record<string, number>,
        variants: GarmentVariant[],
    ) => {
        setActiveConfig(config);
        setInitialItems(
            buildInitialWorkspaceItems(selectedCounts, config, variants),
        );
        setStarted(true);
    };

    return (
        <>
            <Head
                title={
                    started
                        ? `${activeConfig.projectName} — Workspace`
                        : 'New Project Setup'
                }
            />
            {started ? (
                <WorkspaceLayout
                    initialConfig={activeConfig}
                    initialPieces={initialItems.placed}
                    initialTrayItems={initialItems.tray}
                />
            ) : (
                <ProjectSetup
                    initialConfig={defaultConfig}
                    initialCategory={query.category}
                    initialSelectedCounts={{ [defaultVariantForCategory]: 1 }}
                    onComplete={handleSetupComplete}
                />
            )}
        </>
    );
}
