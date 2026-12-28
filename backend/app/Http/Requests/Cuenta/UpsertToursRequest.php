<?php

namespace App\Http\Requests\Cuenta;

use App\Enums\TourStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpsertToursRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'tours' => ['required', 'array', 'min:1', 'max:50'],
            'tours.*.key' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9._-]+$/i'],
            'tours.*.version' => ['required', 'integer', 'min:1', 'max:65535'],
            'tours.*.status' => ['required', Rule::enum(TourStatus::class)],
        ];
    }
}
