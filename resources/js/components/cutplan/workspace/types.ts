export type FabricUnit = 'cm' | 'mm' | 'm';

export type WorkspaceMode = 'manual' | 'ai';

export type CanvasTool = 'select' | 'move' | 'rotate' | 'pan';

export type RotationConstraint = 'any' | '90deg' | 'grainline' | 'locked';

export type GarmentCategoryId =
    | 'shirts'
    | 'trousers'
    | 'hoodies'
    | 'jackets'
    | 'custom';

export interface FabricConfig {
    projectName: string;
    width: number; // stored in current unit
    length: number; // stored in current unit
    unit: FabricUnit;
    edgeMargin: number; // stored in current unit
    minSpacing: number; // stored in current unit
    shapeType?: 'rectangle' | 'custom';
    customImageUrl?: string;
    customImageName?: string;
}

export interface WorkspacePatternTemplate {
    id: string;
    categoryId: GarmentCategoryId;
    categoryLabel: string;
    variantName: string;
    name: string;
    code: string;
    width: number; // SVG units (1 cm = 3 SVG units)
    height: number; // SVG units
    path: string;
    seamPath: string;
    grainLine: { x1: number; y1: number; x2: number; y2: number };
    /** Closed polygon in local template coords (0..width, 0..height) for lightweight overlap & spacing checks */
    polygon: Array<[number, number]>;
    tint: string;
}

export interface GarmentVariant {
    id: string;
    categoryId: GarmentCategoryId;
    name: string;
    description: string;
    pieces: WorkspacePatternTemplate[];
}

export interface GarmentCategory {
    id: GarmentCategoryId;
    number: string;
    name: string;
    subtitle: string;
    previewPath: string;
    variants: GarmentVariant[];
}

export interface WorkspacePiece {
    instanceId: string;
    templateId: string;
    categoryId: GarmentCategoryId;
    categoryLabel: string;
    variantName: string;
    name: string;
    code: string;
    width: number;
    height: number;
    path: string;
    seamPath: string;
    grainLine: { x1: number; y1: number; x2: number; y2: number };
    polygon: Array<[number, number]>;
    tint: string;
    x: number;
    y: number;
    rotation: number;
    locked: boolean;
    allowedRotation: RotationConstraint;
}

export interface TrayPieceItem {
    trayId: string;
    template: WorkspacePatternTemplate;
    quantity: number;
}

export interface AutoArrangeOptions {
    minSpacingOverride?: number;
    respectBoundaries: boolean;
    rotationRule: RotationConstraint;
    respectGrainline: boolean;
}

export interface PieceConflictInfo {
    overlap: boolean;
    spacing: boolean;
    outOfBounds: boolean;
    hasConflict: boolean;
}

export interface ConflictSummary {
    pieceConflicts: Record<string, PieceConflictInfo>;
    overlapPairs: number;
    spacingPairs: number;
    outOfBoundsCount: number;
    totalConflictingPieces: number;
}

export type SaveStatus = 'saved' | 'unsaved' | 'saving';
