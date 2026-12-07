export type DashboardSection = 'overview' | 'projects' | 'library' | 'settings';

export type ProjectStatus = 'In Progress' | 'Draft' | 'Ready to Cut';

export type PatternCategoryId =
    | 'shirts'
    | 'trousers'
    | 'hoodies'
    | 'jackets'
    | 'custom';

export type ProjectFilterId =
    | 'all'
    | 'pinned'
    | 'In Progress'
    | 'Draft'
    | 'Ready to Cut';

export interface MockProject {
    id: string;
    name: string;
    category: PatternCategoryId;
    categoryLabel: string;
    fabricSpec: string;
    pieceCount: number;
    lastEdited: string;
    editedAt: number;
    pinned?: boolean;
    status: ProjectStatus;
    previewPaths: string[];
    pieceLabels: string[];
}

export interface PatternCategoryItem {
    id: string;
    category: PatternCategoryId;
    number: string;
    name: string;
    subtitle: string;
    patternCount: number;
    pieceCount: number;
    previewPaths: string[];
    customImageUrl?: string;
    isCustom?: boolean;
    samplePieces: Array<{
        code: string;
        name: string;
        path: string;
    }>;
}
