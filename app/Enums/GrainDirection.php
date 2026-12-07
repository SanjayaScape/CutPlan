<?php

namespace App\Enums;

enum GrainDirection: string
{
    case Horizontal = 'horizontal';
    case Vertical = 'vertical';
    case Bidirectional = 'bidirectional';
    case Bias = 'bias';
}
