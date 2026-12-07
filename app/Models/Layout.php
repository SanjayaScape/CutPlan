<?php

namespace App\Models;

use App\Enums\LayoutStatus;
use Database\Factories\LayoutFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $optimization_job_id
 * @property string $name
 * @property string $utilization_percentage
 * @property string $used_area
 * @property string $waste_area
 * @property array<string, mixed> $layout_data
 * @property LayoutStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read OptimizationJob $optimizationJob
 * @property-read Collection<int, LayoutPlacement> $placements
 * @property-read Collection<int, Export> $exports
 */
#[Fillable([
    'optimization_job_id',
    'name',
    'utilization_percentage',
    'used_area',
    'waste_area',
    'layout_data',
    'status',
])]
class Layout extends Model
{
    /** @use HasFactory<LayoutFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'utilization_percentage' => 'decimal:2',
            'used_area' => 'decimal:2',
            'waste_area' => 'decimal:2',
            'layout_data' => 'array',
            'status' => LayoutStatus::class,
        ];
    }

    /**
     * @return BelongsTo<OptimizationJob, $this>
     */
    public function optimizationJob(): BelongsTo
    {
        return $this->belongsTo(OptimizationJob::class);
    }

    /**
     * @return HasMany<LayoutPlacement, $this>
     */
    public function placements(): HasMany
    {
        return $this->hasMany(LayoutPlacement::class);
    }

    /**
     * @return HasMany<Export, $this>
     */
    public function exports(): HasMany
    {
        return $this->hasMany(Export::class);
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereHas('optimizationJob.project', function (Builder $projectQuery) use ($user): void {
            $projectQuery->where('user_id', $user->id);
        });
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->optimizationJob->isOwnedBy($user);
    }
}
