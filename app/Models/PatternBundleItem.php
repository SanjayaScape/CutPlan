<?php

namespace App\Models;

use Database\Factories\PatternBundleItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $pattern_bundle_id
 * @property int $pattern_id
 * @property int $quantity
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read PatternBundle $bundle
 * @property-read Pattern $pattern
 */
#[Fillable(['pattern_bundle_id', 'pattern_id', 'quantity'])]
class PatternBundleItem extends Pivot
{
    /** @use HasFactory<PatternBundleItemFactory> */
    use HasFactory;

    public $incrementing = true;

    protected $table = 'pattern_bundle_items';

    protected static function booted(): void
    {
        static::saving(function (PatternBundleItem $item): void {
            if ($item->quantity < 1) {
                throw new InvalidArgumentException(
                    'Pattern bundle item quantity must be at least 1.',
                );
            }

            $bundle = PatternBundle::query()->find($item->pattern_bundle_id);
            $pattern = Pattern::query()->find($item->pattern_id);

            if ($bundle !== null && $pattern !== null && ! $pattern->isAccessibleBy($bundle->user)) {
                throw new InvalidArgumentException(
                    'Pattern bundle cannot reference a private pattern owned by another user.',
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
            'quantity' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<PatternBundle, $this>
     */
    public function bundle(): BelongsTo
    {
        return $this->belongsTo(PatternBundle::class, 'pattern_bundle_id');
    }

    /**
     * @return BelongsTo<Pattern, $this>
     */
    public function pattern(): BelongsTo
    {
        return $this->belongsTo(Pattern::class);
    }
}
