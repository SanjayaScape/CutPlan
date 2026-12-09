<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePatternConfigurationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:1', 'max:150'],
            'quantity' => ['required', 'integer', 'min:1', 'max:500'],
            'rotation_rules' => ['required', 'array'],
            'rotation_rules.mode' => ['required', 'string', Rule::in(['free', 'locked', 'step', 'range'])],
            'rotation_rules.min_deg' => ['nullable', 'numeric', 'min:-360', 'max:360'],
            'rotation_rules.max_deg' => ['nullable', 'numeric', 'min:-360', 'max:360'],
            'rotation_rules.step_deg' => ['nullable', 'numeric', Rule::in([45, 90, 180])],
            'grain_direction' => [
                'nullable',
                'string',
                'max:64',
                'regex:/^(none|vertical|horizontal|bidirectional|bias|angle:-?\d+(\.\d+)?|-?\d+(\.\d+)?)$/i',
            ],
        ];
    }
}
