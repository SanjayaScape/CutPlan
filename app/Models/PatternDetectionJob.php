<?php

namespace App\Models;

use App\Enums\DetectionJobStatus;
use Database\Factories\PatternDetectionJobFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $pattern_id
 * @property DetectionJobStatus $status
 * @property string|null $detection_method
 * @property array<string, mixed>|null $detection_result
 * @property string|null $error_message
 * @property Carbon|null $started_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Pattern $pattern
 */
#[Fillable([
    'pattern_id',
    'status',
    'detection_method',
    'detection_result',
    'error_message',
    'started_at',
    'completed_at',
])]
class PatternDetectionJob extends Model
{
    /** @use HasFactory<PatternDetectionJobFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => DetectionJobStatus::class,
            'detection_result' => 'array',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Pattern, $this>
     */
    public function pattern(): BelongsTo
    {
        return $this->belongsTo(Pattern::class);
    }
}
