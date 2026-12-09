<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;

class CopyPatternRequest extends FormRequest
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
            'source_pattern_id' => ['required', 'integer', 'exists:patterns,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:500'],
        ];
    }
}
