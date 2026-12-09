<?php

namespace App\Models;

use App\Enums\GrainDirection;
use App\Enums\PatternProcessingStatus;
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
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $name
 * @property string|null $description
 * @property string|null $image_path
 * @property string|null $original_image_path
 * @property string|null $image_mime_type
 * @property int|null $image_size_bytes
 * @property int|null $image_width
 * @property int|null $image_height
 * @property list<array{x: float, y: float}>|null $original_polygon_data
 * @property list<array{x: float, y: float}>|null $polygon_data
 * @property string $width
 * @property string $height
 * @property string $area
 * @property string|null $width_mm
 * @property string|null $height_mm
 * @property string|null $area_mm2
 * @property string|null $scale_factor
 * @property GrainDirection|null $grain_direction
 * @property bool $is_system
 * @property PatternProcessingStatus $processing_status
 * @property bool $is_confirmed
 * @property Carbon|null $confirmed_at
 * @property int|null $copied_from_pattern_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read Pattern|null $copiedFromPattern
 * @property-read Collection<int, PatternBundle> $patternBundles
 * @property-read Collection<int, PatternBundleItem> $bundleItems
 * @property-read Collection<int, GarmentModel> $garmentModels
 * @property-read Collection<int, GarmentModelPattern> $garmentModelItems
 * @property-read Collection<int, PatternDetectionJob> $detectionJobs
 * @property-read PatternDetectionJob|null $latestDetectionJob
 * @property-read Collection<int, LayoutPlacement> $layoutPlacements
 */
#[Fillable([
    'user_id',
    'name',
    'description',
    'image_path',
    'original_image_path',
    'image_mime_type',
    'image_size_bytes',
    'image_width',
    'image_height',
    'original_polygon_data',
    'polygon_data',
    'width',
    'height',
    'area',
    'width_mm',
    'height_mm',
    'area_mm2',
    'scale_factor',
    'grain_direction',
    'is_system',
    'processing_status',
    'is_confirmed',
    'confirmed_at',
    'copied_from_pattern_id',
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

            if ($pattern->getAttribute('processing_status') === null) {
                $pattern->processing_status = PatternProcessingStatus::Confirmed;
            }

            if ($pattern->getAttribute('is_confirmed') === null) {
                $pattern->is_confirmed = $pattern->processing_status === PatternProcessingStatus::Confirmed;
            }

            $rawOriginalPolygon = $pattern->getAttribute('original_polygon_data');
            if ($rawOriginalPolygon !== null) {
                if (! is_array($rawOriginalPolygon)) {
                    throw new InvalidArgumentException(
                        'Original polygon geometry must be an array of coordinate points.',
                    );
                }
                $pattern->original_polygon_data = PolygonGeometry::validate($rawOriginalPolygon);
            }

            $rawPolygon = $pattern->getAttribute('polygon_data');
            $isUnconfirmedPipelineState = ! $pattern->is_confirmed
                && $pattern->processing_status !== PatternProcessingStatus::Confirmed;

            if ($rawPolygon === null && $isUnconfirmedPipelineState) {
                if (! is_numeric($pattern->width)) {
                    $pattern->width = '0.00';
                }
                if (! is_numeric($pattern->height)) {
                    $pattern->height = '0.00';
                }
                if (! is_numeric($pattern->area)) {
                    $pattern->area = '0.00';
                }

                return;
            }

            if (! is_array($rawPolygon)) {
                throw new InvalidArgumentException(
                    'Polygon geometry must be an array of coordinate points.',
                );
            }

            $normalized = PolygonGeometry::validate($rawPolygon);
            $pattern->polygon_data = $normalized;

            if (is_numeric($pattern->width_mm) && (float) $pattern->width_mm > 0.0) {
                $pattern->width = number_format(((float) $pattern->width_mm) / 10.0, 2, '.', '');
            }
            if (is_numeric($pattern->height_mm) && (float) $pattern->height_mm > 0.0) {
                $pattern->height = number_format(((float) $pattern->height_mm) / 10.0, 2, '.', '');
            }
            if (is_numeric($pattern->area_mm2) && (float) $pattern->area_mm2 > 0.0) {
                $pattern->area = number_format(((float) $pattern->area_mm2) / 100.0, 2, '.', '');
            }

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
            'image_size_bytes' => 'integer',
            'image_width' => 'integer',
            'image_height' => 'integer',
            'original_polygon_data' => 'array',
            'polygon_data' => 'array',
            'width' => 'decimal:2',
            'height' => 'decimal:2',
            'area' => 'decimal:2',
            'width_mm' => 'decimal:2',
            'height_mm' => 'decimal:2',
            'area_mm2' => 'decimal:2',
            'scale_factor' => 'decimal:6',
            'grain_direction' => GrainDirection::class,
            'is_system' => 'boolean',
            'processing_status' => PatternProcessingStatus::class,
            'is_confirmed' => 'boolean',
            'confirmed_at' => 'datetime',
            'copied_from_pattern_id' => 'integer',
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
     * @return BelongsTo<self, $this>
     */
    public function copiedFromPattern(): BelongsTo
    {
        return $this->belongsTo(self::class, 'copied_from_pattern_id');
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
     * @return BelongsToMany<GarmentModel, $this, GarmentModelPattern>
     */
    public function garmentModels(): BelongsToMany
    {
        return $this->belongsToMany(GarmentModel::class, 'garment_model_patterns')
            ->using(GarmentModelPattern::class)
            ->withPivot(['id', 'quantity', 'rotation_rules', 'grain_direction'])
            ->withTimestamps();
    }

    /**
     * @return HasMany<GarmentModelPattern, $this>
     */
    public function garmentModelItems(): HasMany
    {
        return $this->hasMany(GarmentModelPattern::class);
    }

    /**
     * @return HasMany<PatternDetectionJob, $this>
     */
    public function detectionJobs(): HasMany
    {
        return $this->hasMany(PatternDetectionJob::class);
    }

    /**
     * @return HasOne<PatternDetectionJob, $this>
     */
    public function latestDetectionJob(): HasOne
    {
        return $this->hasOne(PatternDetectionJob::class)->latestOfMany();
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

    /**
     * Determine whether this pattern has a valid confirmed polygon and calibrated physical dimensions.
     */
    public function isReadyForOptimization(): bool
    {
        if (! $this->is_confirmed || $this->processing_status !== PatternProcessingStatus::Confirmed) {
            return false;
        }

        $rawPolygon = $this->getAttribute('polygon_data');
        if (! is_array($rawPolygon) || count($rawPolygon) < 3) {
            return false;
        }

        try {
            PolygonGeometry::validate($rawPolygon);
        } catch (InvalidArgumentException) {
            return false;
        }

        if ($this->original_image_path !== null) {
            return is_numeric($this->width_mm)
                && (float) $this->width_mm > 0.0
                && is_numeric($this->height_mm)
                && (float) $this->height_mm > 0.0
                && is_numeric($this->area_mm2)
                && (float) $this->area_mm2 > 0.0
                && is_numeric($this->scale_factor)
                && (float) $this->scale_factor > 0.0;
        }

        return (float) $this->width > 0.0 && (float) $this->height > 0.0 && (float) $this->area > 0.0;
    }
}
