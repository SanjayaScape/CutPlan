export type DashboardSection = 'overview' | 'projects' | 'library' | 'settings';

export type ProjectStatus = 'In Progress' | 'Draft' | 'Ready to Cut';

export type PatternCategoryId = 'shirts' | 'trousers' | 'hoodies' | 'jackets';

export interface MockProject {
    id: string;
    name: string;
    category: PatternCategoryId;
    categoryLabel: string;
    fabricSpec: string;
    pieceCount: number;
    lastEdited: string;
    status: ProjectStatus;
    previewPaths: string[];
    pieceLabels: string[];
}

export interface PatternCategoryItem {
    id: PatternCategoryId;
    number: string;
    name: string;
    subtitle: string;
    patternCount: number;
    pieceCount: number;
    previewPaths: string[];
    samplePieces: Array<{
        code: string;
        name: string;
        path: string;
    }>;
}
