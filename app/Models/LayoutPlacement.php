<?php

namespace App\Models;

use App\Support\PolygonGeometry;
use Database\Factories\LayoutPlacementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $layout_id
 * @property int $pattern_id
 * @property int $quantity
 * @property string $position_x
 * @property string $position_y
 * @property string $rotation
 * @property list<array{x: float, y: float}> $polygon_data
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Layout $layout
 * @property-read Pattern $pattern
 */
#[Fillable([
    'layout_id',
    'pattern_id',
    'quantity',
    'position_x',
    'position_y',
    'rotation',
    'polygon_data',
])]
class LayoutPlacement extends Model
{
    /** @use HasFactory<LayoutPlacementFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (LayoutPlacement $placement): void {
            if ($placement->quantity < 1) {
                throw new InvalidArgumentException(
                    'Layout placement quantity must be at least 1.',
                );
            }

            $rawPolygon = $placement->getAttribute('polygon_data');
            if (! is_array($rawPolygon)) {
                throw new InvalidArgumentException(
                    'Polygon geometry must be an array of coordinate points.',
                );
            }

            $placement->polygon_data = PolygonGeometry::validate($rawPolygon);
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'position_x' => 'decimal:2',
            'position_y' => 'decimal:2',
            'rotation' => 'decimal:2',
            'polygon_data' => 'array',
        ];
    }

    /**
     * @return BelongsTo<Layout, $this>
     */
    public function layout(): BelongsTo
    {
        return $this->belongsTo(Layout::class);
    }

    /**
     * @return BelongsTo<Pattern, $this>
     */
    public function pattern(): BelongsTo
    {
        return $this->belongsTo(Pattern::class);
    }
}
