<?php

namespace App\Models;

use App\Enums\FabricSourceType;
use App\Enums\FabricStatus;
use App\Enums\GrainDirection;
use App\Support\PolygonGeometry;
use Database\Factories\FabricFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $project_id
 * @property string $name
 * @property FabricSourceType $source_type
 * @property string|null $image_path
 * @property string|null $width
 * @property string|null $height
 * @property string $area
 * @property list<array{x: float, y: float}> $polygon_data
 * @property GrainDirection|null $grain_direction
 * @property FabricStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Project $project
 * @property-read Collection<int, OptimizationJob> $optimizationJobs
 */
#[Fillable([
    'project_id',
    'name',
    'source_type',
    'image_path',
    'width',
    'height',
    'area',
    'polygon_data',
    'grain_direction',
    'status',
])]
class Fabric extends Model
{
    /** @use HasFactory<FabricFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (Fabric $fabric): void {
            $rawPolygon = $fabric->getAttribute('polygon_data');
            if (! is_array($rawPolygon)) {
                throw new InvalidArgumentException(
                    'Polygon geometry must be an array of coordinate points.',
                );
            }

            $normalized = PolygonGeometry::validate($rawPolygon);
            $fabric->polygon_data = $normalized;

            if (! is_numeric($fabric->area) || (float) $fabric->area <= 0.0) {
                $fabric->area = number_format(PolygonGeometry::calculateArea($normalized), 2, '.', '');
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source_type' => FabricSourceType::class,
            'width' => 'decimal:2',
            'height' => 'decimal:2',
            'area' => 'decimal:2',
            'polygon_data' => 'array',
            'grain_direction' => GrainDirection::class,
            'status' => FabricStatus::class,
        ];
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return HasMany<OptimizationJob, $this>
     */
    public function optimizationJobs(): HasMany
    {
        return $this->hasMany(OptimizationJob::class);
    }

    /**
     * Apply user-corrected polygon boundaries and mark the fabric as confirmed.
     *
     * @param  array<int, mixed>  $polygonData
     */
    public function confirmBoundary(
        array $polygonData,
        ?float $width = null,
        ?float $height = null,
    ): self {
        $normalized = PolygonGeometry::validate($polygonData);
        $bbox = PolygonGeometry::calculateBoundingBox($normalized);

        $this->polygon_data = $normalized;
        $this->width = number_format($width ?? $bbox['width'], 2, '.', '');
        $this->height = number_format($height ?? $bbox['height'], 2, '.', '');
        $this->area = number_format(PolygonGeometry::calculateArea($normalized), 2, '.', '');
        $this->status = FabricStatus::Confirmed;
        $this->save();

        return $this;
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereHas('project', function (Builder $projectQuery) use ($user): void {
            $projectQuery->where('user_id', $user->id);
        });
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->project->isOwnedBy($user);
    }
}
