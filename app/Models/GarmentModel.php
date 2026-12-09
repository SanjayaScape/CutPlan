<?php

namespace App\Models;

use App\Enums\GarmentModelStatus;
use Database\Factories\GarmentModelFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string|null $description
 * @property string|null $category
 * @property GarmentModelStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read User $user
 * @property-read Collection<int, GarmentModelPattern> $modelPatterns
 * @property-read Collection<int, Pattern> $patterns
 */
#[Fillable(['user_id', 'name', 'description', 'category', 'status'])]
class GarmentModel extends Model
{
    /** @use HasFactory<GarmentModelFactory> */
    use HasFactory, SoftDeletes;

    protected static function booted(): void
    {
        static::saving(function (GarmentModel $garmentModel): void {
            if ($garmentModel->getAttribute('user_id') === null) {
                throw new InvalidArgumentException(
                    'Garment model must belong to an owner user.',
                );
            }

            if ($garmentModel->getAttribute('status') === null) {
                $garmentModel->status = GarmentModelStatus::Draft;
            }

            if ($garmentModel->status === GarmentModelStatus::Ready) {
                if (! $garmentModel->exists || ! $garmentModel->hasAllPatternsConfirmedAndValid()) {
                    throw new InvalidArgumentException(
                        'Garment model can only be marked ready when it contains at least one pattern and all patterns are confirmed and calibrated.',
                    );
                }
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => GarmentModelStatus::class,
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
     * @return HasMany<GarmentModelPattern, $this>
     */
    public function modelPatterns(): HasMany
    {
        return $this->hasMany(GarmentModelPattern::class);
    }

    /**
     * @return BelongsToMany<Pattern, $this, GarmentModelPattern>
     */
    public function patterns(): BelongsToMany
    {
        return $this->belongsToMany(Pattern::class, 'garment_model_patterns')
            ->using(GarmentModelPattern::class)
            ->withPivot(['id', 'quantity', 'rotation_rules', 'grain_direction'])
            ->withTimestamps();
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id);
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    public function hasAllPatternsConfirmedAndValid(): bool
    {
        $patterns = $this->patterns()->get();
        if ($patterns->isEmpty()) {
            return false;
        }

        foreach ($patterns as $pattern) {
            if (! $pattern->isReadyForOptimization()) {
                return false;
            }
        }

        return true;
    }

    public function isReadyForOptimization(): bool
    {
        return $this->status === GarmentModelStatus::Ready
            && $this->hasAllPatternsConfirmedAndValid();
    }
}
