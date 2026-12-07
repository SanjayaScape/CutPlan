<?php

namespace App\Models;

use Database\Factories\PatternBundleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string|null $description
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Collection<int, PatternBundleItem> $items
 * @property-read Collection<int, Pattern> $patterns
 */
#[Fillable(['user_id', 'name', 'description'])]
class PatternBundle extends Model
{
    /** @use HasFactory<PatternBundleFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<PatternBundleItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PatternBundleItem::class);
    }

    /**
     * @return BelongsToMany<Pattern, $this, PatternBundleItem>
     */
    public function patterns(): BelongsToMany
    {
        return $this->belongsToMany(Pattern::class, 'pattern_bundle_items')
            ->using(PatternBundleItem::class)
            ->withPivot('quantity')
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
}
