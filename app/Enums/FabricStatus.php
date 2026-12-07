<?php

namespace App\Enums;

enum FabricStatus: string
{
    case PendingReview = 'pending_review';
    case Confirmed = 'confirmed';
    case Archived = 'archived';
}
