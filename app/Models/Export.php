<?php

namespace App\Models;

use App\Enums\ExportFormat;
use App\Enums\ExportStatus;
use Database\Factories\ExportFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $layout_id
 * @property int $user_id
 * @property ExportFormat $format
 * @property string $file_path
 * @property ExportStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Layout $layout
 * @property-read User $user
 */
#[Fillable(['layout_id', 'user_id', 'format', 'file_path', 'status'])]
class Export extends Model
{
    /** @use HasFactory<ExportFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (Export $export): void {
            $layout = Layout::query()
                ->with('optimizationJob.project')
                ->find($export->layout_id);

            if ($layout !== null && $layout->optimizationJob->project->user_id !== $export->user_id) {
                throw new InvalidArgumentException(
                    'Export user must match the owner of the layout project.',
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
            'format' => ExportFormat::class,
            'status' => ExportStatus::class,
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
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id)
            ->whereHas('layout.optimizationJob.project', function (Builder $projectQuery) use ($user): void {
                $projectQuery->where('user_id', $user->id);
            });
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id && $this->layout->isOwnedBy($user);
    }
}
