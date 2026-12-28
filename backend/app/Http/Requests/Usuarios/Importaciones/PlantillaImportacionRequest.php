<?php

namespace App\Http\Requests\Usuarios\Importaciones;

use App\Enums\Usuarios\TipoImportacion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Validación de `GET /importaciones/plantilla?tipo=&formato=`. */
class PlantillaImportacionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'tipo' => ['required', Rule::enum(TipoImportacion::class)],
            'formato' => ['sometimes', 'string', Rule::in(['xlsx', 'csv'])],
        ];
    }
}
