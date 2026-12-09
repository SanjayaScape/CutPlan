export type PatternPoint = {
    x: number;
    y: number;
};

export type PatternGeometry = PatternPoint[];

export interface PixelBoundingBox {
    width: number;
    height: number;
    min_x: number;
    min_y: number;
    max_x: number;
    max_y: number;
}

export type GarmentModelStatusValue = 'draft' | 'ready';

export type PatternProcessingStatusValue =
    | 'uploaded'
    | 'queued'
    | 'processing'
    | 'needs_review'
    | 'needs_manual_drawing'
    | 'confirmed'
    | 'failed';

export type DetectionJobStatusValue =
    | 'pending'
    | 'processing'
    | 'completed'
    | 'failed';

export type RotationConstraintMode = 'free' | 'locked' | 'step' | 'range';

export type RotationRules = {
    mode: RotationConstraintMode;
    min_deg: number;
    max_deg: number;
    step_deg: number | null;
    allowed_angles: number[] | null;
};

export interface PatternConfiguration {
    name: string;
    quantity: number;
    rotation_rules: RotationRules;
    grain_direction: string | null;
}

export interface CalibrationData {
    axis: 'width' | 'height';
    known_value: number;
    unit: 'mm' | 'cm';
}

export interface PatternDetectionJob {
    id: number;
    status: DetectionJobStatusValue;
    detection_method: string | null;
    error_message: string | null;
    ambiguous_candidates: boolean;
    perspective_warning: boolean;
    candidate_polygons: PatternGeometry[];
    message: string | null;
    started_at: string | null;
    completed_at: string | null;
}

export interface GarmentPattern {
    id: number;
    name: string;
    description: string | null;
    has_image: boolean;
    image_url: string | null;
    image_mime_type: string | null;
    image_size_bytes: number | null;
    image_width: number | null;
    image_height: number | null;
    original_polygon_data: PatternGeometry | null;
    polygon_data: PatternGeometry | null;
    preview_svg_path: string;
    pixel_bounding_box: PixelBoundingBox | null;
    pixel_area: number | null;
    width_mm: number | null;
    height_mm: number | null;
    area_mm2: number | null;
    scale_factor: number | null;
    is_calibrated: boolean;
    processing_status: PatternProcessingStatusValue;
    is_processing: boolean;
    is_confirmed: boolean;
    is_ready_for_optimization: boolean;
    confirmed_at: string | null;
    copied_from_pattern_id: number | null;
    quantity: number;
    rotation_rules: RotationRules;
    grain_direction: string | null;
    latest_detection_job: PatternDetectionJob | null;
}

export interface GarmentModel {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    status: GarmentModelStatusValue;
    pattern_count: number;
    confirmed_pattern_count: number;
    processing_pattern_count: number;
    failed_pattern_count: number;
    total_piece_quantity: number;
    is_ready_for_optimization: boolean;
    preview_paths: string[];
    created_at: string | null;
    updated_at: string | null;
    created_label: string;
    updated_label: string;
}

export interface ReusablePatternSummary {
    id: number;
    name: string;
    source_model_names: string[];
    width_mm: number | null;
    height_mm: number | null;
    area_mm2: number | null;
    is_confirmed: boolean;
    processing_status: PatternProcessingStatusValue;
    preview_svg_path: string;
    image_url: string | null;
}

export interface UploadLimits {
    max_upload_kb: number;
    max_files_per_batch: number;
    allowed_extensions: string[];
}

export interface UploadFailureNotice {
    filename: string;
    error: string;
}

export interface SiblingPatternNav {
    id: number;
    name: string;
    processing_status: PatternProcessingStatusValue;
    is_confirmed: boolean;
}

export type EditorTool = 'select' | 'add' | 'delete' | 'draw' | 'pan';
