<?php

namespace App\Http\Requests\Documentos\Plantel;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Carga de escudo institucional personalizado (`POST /documentos/plantel/escudo`).
 */
class UploadEscudoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $maxKb = (int) config('documentos.escudo_max_kb', 2048);

        return [
            'escudo' => ['required', 'file', 'mimes:png,jpg,jpeg,webp', "max:{$maxKb}"],
        ];
    }
}
