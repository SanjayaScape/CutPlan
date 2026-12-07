<?php

namespace App\Models;

use App\Enums\GrainDirection;
use App\Support\PolygonGeometry;
use Database\Factories\PatternFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $name
 * @property string|null $description
 * @property string|null $image_path
 * @property list<array{x: float, y: float}> $polygon_data
 * @property string $width
 * @property string $height
 * @property string $area
 * @property GrainDirection|null $grain_direction
 * @property bool $is_system
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read Collection<int, PatternBundle> $patternBundles
 * @property-read Collection<int, PatternBundleItem> $bundleItems
 * @property-read Collection<int, LayoutPlacement> $layoutPlacements
 */
#[Fillable([
    'user_id',
    'name',
    'description',
    'image_path',
    'polygon_data',
    'width',
    'height',
    'area',
    'grain_direction',
    'is_system',
])]
class Pattern extends Model
{
    /** @use HasFactory<PatternFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (Pattern $pattern): void {
            if ($pattern->is_system && $pattern->user_id !== null) {
                throw new InvalidArgumentException(
                    'System patterns must not be owned by a specific user.',
                );
            }

            if (! $pattern->is_system && $pattern->user_id === null) {
                throw new InvalidArgumentException(
                    'Custom user patterns must belong to an owner user.',
                );
            }

            $rawPolygon = $pattern->getAttribute('polygon_data');
            if (! is_array($rawPolygon)) {
                throw new InvalidArgumentException(
                    'Polygon geometry must be an array of coordinate points.',
                );
            }

            $normalized = PolygonGeometry::validate($rawPolygon);
            $pattern->polygon_data = $normalized;

            $bbox = PolygonGeometry::calculateBoundingBox($normalized);
            if (! is_numeric($pattern->width) || (float) $pattern->width <= 0.0) {
                $pattern->width = number_format($bbox['width'], 2, '.', '');
            }
            if (! is_numeric($pattern->height) || (float) $pattern->height <= 0.0) {
                $pattern->height = number_format($bbox['height'], 2, '.', '');
            }
            if (! is_numeric($pattern->area) || (float) $pattern->area <= 0.0) {
                $pattern->area = number_format(PolygonGeometry::calculateArea($normalized), 2, '.', '');
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'polygon_data' => 'array',
            'width' => 'decimal:2',
            'height' => 'decimal:2',
            'area' => 'decimal:2',
            'grain_direction' => GrainDirection::class,
            'is_system' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsToMany<PatternBundle, $this, PatternBundleItem>
     */
    public function patternBundles(): BelongsToMany
    {
        return $this->belongsToMany(PatternBundle::class, 'pattern_bundle_items')
            ->using(PatternBundleItem::class)
            ->withPivot('quantity')
            ->withTimestamps();
    }

    /**
     * @return HasMany<PatternBundleItem, $this>
     */
    public function bundleItems(): HasMany
    {
        return $this->hasMany(PatternBundleItem::class);
    }

    /**
     * @return HasMany<LayoutPlacement, $this>
     */
    public function layoutPlacements(): HasMany
    {
        return $this->hasMany(LayoutPlacement::class);
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeAccessibleBy(Builder $query, User $user): Builder
    {
        return $query->where(function (Builder $sub) use ($user): void {
            $sub->where('is_system', true)
                ->orWhere('user_id', $user->id);
        });
    }

    public function isAccessibleBy(User $user): bool
    {
        return $this->is_system || $this->user_id === $user->id;
    }

    public function isOwnedBy(User $user): bool
    {
        return ! $this->is_system && $this->user_id === $user->id;
    }
}
