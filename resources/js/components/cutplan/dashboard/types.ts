export type DashboardSection = 'overview' | 'projects' | 'library' | 'settings';

export type ProjectStatus = 'In Progress' | 'Draft' | 'Ready to Cut';

export type PatternCategoryId =
    | 'shirts'
    | 'trousers'
    | 'hoodies'
    | 'jackets'
    | 'custom';

export type PatternFilterId = PatternCategoryId | 'all' | 'pinned';

export type ProjectFilterId =
    | 'all'
    | 'pinned'
    | 'In Progress'
    | 'Draft'
    | 'Ready to Cut';

export type UtilizationPeriod = 'weekly' | 'monthly' | 'yearly';

export interface DashboardOverviewStats {
    total_projects: number;
    projects_by_status: {
        draft: number;
        active: number;
        completed: number;
        archived: number;
    };
    total_fabrics: number;
    average_utilization: number | null;
    total_optimizations: number;
    optimizations_by_status: {
        pending: number;
        processing: number;
        completed: number;
        failed: number;
    };
}

export interface UtilizationChartPoint {
    bucket: string;
    average_utilization: number;
    optimization_count: number;
}

export interface DashboardUtilizationChart {
    period: UtilizationPeriod;
    points: UtilizationChartPoint[];
}

export interface DashboardProject {
    id: string;
    numericId?: number;
    name: string;
    description?: string | null;
    category: PatternCategoryId;
    categoryLabel: string;
    fabricSpec: string;
    pieceCount: number;
    lastEdited: string;
    createdAt?: string | null;
    updatedAt?: string | null;
    editedAt: number;
    pinned?: boolean;
    status: ProjectStatus;
    utilizationPercentage?: number | null;
    previewPaths: string[];
    pieceLabels: string[];
}

/** Alias preserved for existing component compatibility */
export type MockProject = DashboardProject;

export interface PatternCategoryItem {
    id: string;
    numericId?: number;
    category: PatternCategoryId;
    number: string;
    name: string;
    subtitle: string;
    patternCount: number;
    pieceCount: number;
    pinned?: boolean;
    previewPaths: string[];
    customImageUrl?: string;
    isCustom?: boolean;
    samplePieces: Array<{
        code: string;
        name: string;
        path: string;
    }>;
}

export interface DashboardPageProps {
    stats: DashboardOverviewStats;
    utilizationChart: DashboardUtilizationChart;
    projects: DashboardProject[];
    patternLibrary: PatternCategoryItem[];
    dashboardError: string | null;
}
