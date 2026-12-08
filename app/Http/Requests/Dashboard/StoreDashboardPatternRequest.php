<?php

namespace App\Http\Requests\Dashboard;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDashboardPatternRequest extends FormRequest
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
            'category' => [
                'required',
                'string',
                Rule::in(['shirts', 'trousers', 'hoodies', 'jackets', 'custom']),
            ],
            'subtitle' => ['nullable', 'string', 'max:300'],
            'piece_count' => ['nullable', 'integer', 'min:1', 'max:50'],
            'preview_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,svg', 'max:2048'],
        ];
    }
}
