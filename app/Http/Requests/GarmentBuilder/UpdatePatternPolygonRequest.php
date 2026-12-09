<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePatternPolygonRequest extends FormRequest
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
            'polygon_data' => ['required', 'array', 'min:3', 'max:500'],
            'polygon_data.*.x' => ['required', 'numeric'],
            'polygon_data.*.y' => ['required', 'numeric'],
        ];
    }
}
