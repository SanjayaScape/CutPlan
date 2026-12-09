<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Private Storage Disk
    |--------------------------------------------------------------------------
    |
    | Uploaded garment pattern images are stored in private storage ("local"
    | maps to storage/app/private) and streamed only through authenticated,
    | policy-checked Laravel responses.
    |
    */
    'storage_disk' => env('PATTERN_STORAGE_DISK', 'local'),

    'storage_directory' => env('PATTERN_STORAGE_DIRECTORY', 'garment-patterns'),

    /*
    |--------------------------------------------------------------------------
    | Upload Validation Limits
    |--------------------------------------------------------------------------
    */
    'max_upload_kb' => (int) env('PATTERN_MAX_UPLOAD_KB', 10240),

    'max_files_per_batch' => (int) env('PATTERN_MAX_BATCH_FILES', 20),

    'allowed_mimes' => ['png', 'jpg', 'jpeg'],

    /*
    |--------------------------------------------------------------------------
    | Python + OpenCV Worker Configuration
    |--------------------------------------------------------------------------
    */
    'python_binary' => env('PATTERN_PYTHON_BINARY'),

    'worker_script' => base_path('scripts/opencv_contour_worker.py'),

    'timeout_seconds' => (int) env('PATTERN_OPENCV_TIMEOUT', 45),

    'queue' => env('PATTERN_DETECTION_QUEUE', 'default'),
];
