<?php

namespace App\Models;

use Database\Factories\GarmentModelPatternFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $garment_model_id
 * @property int $pattern_id
 * @property int $quantity
 * @property array{
 *     mode: string,
 *     min_deg: float,
 *     max_deg: float,
 *     step_deg: float|null,
 *     allowed_angles: list<float>|null
 * } $rotation_rules
 * @property string|null $grain_direction
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read GarmentModel $garmentModel
 * @property-read Pattern $pattern
 */
#[Fillable([
    'garment_model_id',
    'pattern_id',
    'quantity',
    'rotation_rules',
    'grain_direction',
])]
class GarmentModelPattern extends Pivot
{
    /** @use HasFactory<GarmentModelPatternFactory> */
    use HasFactory;

    public $incrementing = true;

    protected $table = 'garment_model_patterns';

    protected static function booted(): void
    {
        static::saving(function (GarmentModelPattern $item): void {
            if ($item->quantity < 1) {
                throw new InvalidArgumentException(
                    'Pattern quantity in a garment model must be a positive integer (>= 1).',
                );
            }

            $rawRotation = $item->getAttribute('rotation_rules');
            $item->rotation_rules = self::normalizeRotationRules(
                is_array($rawRotation) ? $rawRotation : null,
            );

            $rawGrain = $item->getAttribute('grain_direction');
            $item->grain_direction = is_string($rawGrain) ? self::normalizeGrainDirection($rawGrain) : null;

            $garmentModel = GarmentModel::withTrashed()->find($item->garment_model_id);
            $pattern = Pattern::query()->find($item->pattern_id);

            if ($garmentModel !== null && $pattern !== null && ! $pattern->isOwnedBy($garmentModel->user)) {
                throw new InvalidArgumentException(
                    'Garment model cannot attach a pattern not owned by the garment model owner.',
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
            'rotation_rules' => 'array',
        ];
    }

    /**
     * Default unrestricted rotation rules (0-360 degrees free rotation).
     *
     * @return array{
     *     mode: string,
     *     min_deg: float,
     *     max_deg: float,
     *     step_deg: float|null,
     *     allowed_angles: list<float>|null
     * }
     */
    public static function defaultRotationRules(): array
    {
        return [
            'mode' => 'free',
            'min_deg' => 0.0,
            'max_deg' => 360.0,
            'step_deg' => null,
            'allowed_angles' => null,
        ];
    }

    /**
     * Validate and normalize structured rotation constraint payloads for nesting optimization.
     *
     * @param  array<string, mixed>|null  $rules
     * @return array{
     *     mode: string,
     *     min_deg: float,
     *     max_deg: float,
     *     step_deg: float|null,
     *     allowed_angles: list<float>|null
     * }
     */
    public static function normalizeRotationRules(?array $rules): array
    {
        if ($rules === null || $rules === []) {
            return self::defaultRotationRules();
        }

        $mode = isset($rules['mode']) && is_string($rules['mode'])
            ? strtolower(trim($rules['mode']))
            : 'free';

        if (! in_array($mode, ['free', 'locked', 'step', 'range'], true)) {
            throw new InvalidArgumentException("Unsupported rotation constraint mode: {$mode}");
        }

        if ($mode === 'free') {
            return self::defaultRotationRules();
        }

        if ($mode === 'locked') {
            $angle = isset($rules['min_deg']) && is_numeric($rules['min_deg'])
                ? round(fmod(fmod((float) $rules['min_deg'], 360.0) + 360.0, 360.0), 2)
                : 0.0;

            return [
                'mode' => 'locked',
                'min_deg' => $angle,
                'max_deg' => $angle,
                'step_deg' => null,
                'allowed_angles' => [$angle],
            ];
        }

        if ($mode === 'step') {
            $step = isset($rules['step_deg']) && is_numeric($rules['step_deg'])
                ? (float) $rules['step_deg']
                : 180.0;

            if (! in_array($step, [45.0, 90.0, 180.0], true)) {
                throw new InvalidArgumentException('Rotation step_deg must be one of 45, 90, or 180 degrees.');
            }

            $angles = [];
            for ($deg = 0.0; $deg < 360.0; $deg += $step) {
                $angles[] = round($deg, 2);
            }

            return [
                'mode' => 'step',
                'min_deg' => 0.0,
                'max_deg' => 360.0,
                'step_deg' => round($step, 2),
                'allowed_angles' => $angles,
            ];
        }

        // mode === 'range'
        $minDeg = isset($rules['min_deg']) && is_numeric($rules['min_deg'])
            ? round((float) $rules['min_deg'], 2)
            : 0.0;
        $maxDeg = isset($rules['max_deg']) && is_numeric($rules['max_deg'])
            ? round((float) $rules['max_deg'], 2)
            : 360.0;

        if ($minDeg < -360.0 || $maxDeg > 360.0 || $maxDeg < $minDeg) {
            throw new InvalidArgumentException('Invalid rotation angle range bounds.');
        }

        return [
            'mode' => 'range',
            'min_deg' => $minDeg,
            'max_deg' => $maxDeg,
            'step_deg' => null,
            'allowed_angles' => null,
        ];
    }

    /**
     * Normalize optional grain direction to a canonical orientation or angle string.
     */
    public static function normalizeGrainDirection(?string $grain): ?string
    {
        if ($grain === null) {
            return null;
        }

        $trimmed = strtolower(trim($grain));
        if ($trimmed === '' || $trimmed === 'none') {
            return null;
        }

        if (in_array($trimmed, ['vertical', 'horizontal', 'bidirectional', 'bias'], true)) {
            return $trimmed;
        }

        if (preg_match('/^angle:(-?\d+(?:\.\d+)?)$/', $trimmed, $matches) === 1) {
            $deg = round(fmod(fmod((float) $matches[1], 360.0) + 360.0, 360.0), 2);

            return 'angle:'.number_format($deg, 2, '.', '');
        }

        if (is_numeric($trimmed)) {
            $deg = round(fmod(fmod((float) $trimmed, 360.0) + 360.0, 360.0), 2);

            return 'angle:'.number_format($deg, 2, '.', '');
        }

        throw new InvalidArgumentException("Unsupported grain direction format: {$grain}");
    }

    /**
     * @return BelongsTo<GarmentModel, $this>
     */
    public function garmentModel(): BelongsTo
    {
        return $this->belongsTo(GarmentModel::class);
    }

    /**
     * @return BelongsTo<Pattern, $this>
     */
    public function pattern(): BelongsTo
    {
        return $this->belongsTo(Pattern::class);
    }
}
