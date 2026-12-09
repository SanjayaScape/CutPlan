<?php

namespace App\Enums;

enum PatternProcessingStatus: string
{
    case Uploaded = 'uploaded';
    case Queued = 'queued';
    case Processing = 'processing';
    case NeedsReview = 'needs_review';
    case NeedsManualDrawing = 'needs_manual_drawing';
    case Confirmed = 'confirmed';
    case Failed = 'failed';
}
