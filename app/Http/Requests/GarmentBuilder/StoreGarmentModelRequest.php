<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;

class StoreGarmentModelRequest extends FormRequest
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
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category' => ['nullable', 'string', 'max:64'],
        ];
    }
}
