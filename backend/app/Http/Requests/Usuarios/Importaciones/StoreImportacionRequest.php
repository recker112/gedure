<?php

namespace App\Http\Requests\Usuarios\Importaciones;

use App\Enums\Usuarios\TipoImportacion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Validación de `POST /importaciones` (multipart `{archivo, tipo}`). */
class StoreImportacionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $maxKb = (int) config('usuarios.importacion.max_kb', 5120);

        return [
            'tipo' => ['required', Rule::enum(TipoImportacion::class)],
            'archivo' => [
                'required',
                'file',
                'max:'.$maxKb,
                'extensions:csv,xlsx',
            ],
        ];
    }
}
