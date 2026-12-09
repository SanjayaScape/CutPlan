<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CalibratePatternDimensionsRequest extends FormRequest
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
            'axis' => ['required', 'string', Rule::in(['width', 'height'])],
            'known_value' => ['required', 'numeric', 'gt:0', 'max:100000'],
            'unit' => ['required', 'string', Rule::in(['mm', 'cm'])],
        ];
    }
}
