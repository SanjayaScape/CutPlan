<?php

namespace App\Http\Requests\GarmentBuilder;

use Illuminate\Foundation\Http\FormRequest;

class UploadGarmentPatternsRequest extends FormRequest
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
        $maxBatch = max(1, (int) config('pattern_processing.max_files_per_batch', 20));

        return [
            'files' => ['required', 'array', 'min:1', "max:{$maxBatch}"],
        ];
    }
}
