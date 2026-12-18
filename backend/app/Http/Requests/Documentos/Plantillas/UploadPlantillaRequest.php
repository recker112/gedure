<?php

namespace App\Http\Requests\Documentos\Plantillas;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Carga de una plantilla `.docx` oficial del MPPE
 * (`POST /documentos/plantillas/{plantillaId}/archivo`).
 */
class UploadPlantillaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $maxKb = (int) config('documentos.plantilla_max_kb', 5120);

        return [
            'archivo' => ['required', 'file', 'mimes:docx', "max:{$maxKb}"],
        ];
    }
}
