<?php

namespace App\Enums;

enum FabricSourceType: string
{
    case PhotoUpload = 'photo_upload';
    case ManualPolygon = 'manual_polygon';
}
