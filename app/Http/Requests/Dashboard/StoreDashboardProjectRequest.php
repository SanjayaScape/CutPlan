<?php

namespace App\Http\Requests\Dashboard;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDashboardProjectRequest extends FormRequest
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
            'fabric' => ['nullable', 'string', 'max:200'],
        ];
    }
}
