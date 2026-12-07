<?php

namespace App\Models;

use App\Enums\OptimizationJobStatus;
use Database\Factories\OptimizationJobFactory;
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
 * @property int $fabric_id
 * @property OptimizationJobStatus $status
 * @property string|null $algorithm
 * @property array<string, mixed> $configuration
 * @property Carbon|null $started_at
 * @property Carbon|null $completed_at
 * @property string|null $error_message
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Project $project
 * @property-read Fabric $fabric
 * @property-read Collection<int, Layout> $layouts
 */
#[Fillable([
    'project_id',
    'fabric_id',
    'status',
    'algorithm',
    'configuration',
    'started_at',
    'completed_at',
    'error_message',
])]
class OptimizationJob extends Model
{
    /** @use HasFactory<OptimizationJobFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (OptimizationJob $job): void {
            $fabric = Fabric::query()->find($job->fabric_id);

            if ($fabric !== null && $fabric->project_id !== $job->project_id) {
                throw new InvalidArgumentException(
                    'Optimization job fabric must belong to the same project.',
                );
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => OptimizationJobStatus::class,
            'configuration' => 'array',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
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
     * @return BelongsTo<Fabric, $this>
     */
    public function fabric(): BelongsTo
    {
        return $this->belongsTo(Fabric::class);
    }

    /**
     * @return HasMany<Layout, $this>
     */
    public function layouts(): HasMany
    {
        return $this->hasMany(Layout::class);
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
