<?php

namespace App\Enums;

enum ExportFormat: string
{
    case Svg = 'svg';
    case Pdf = 'pdf';
    case Dxf = 'dxf';
}
