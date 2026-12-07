<?php

namespace App\Enums;

enum LayoutStatus: string
{
    case Draft = 'draft';
    case Ready = 'ready';
    case Selected = 'selected';
    case Archived = 'archived';
}
