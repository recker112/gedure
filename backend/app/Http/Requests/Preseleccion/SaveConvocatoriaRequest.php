<?php

namespace App\Http\Requests\Preseleccion;

use Illuminate\Foundation\Http\FormRequest;

class SaveConvocatoriaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'periodo_escolar_id' => ['required', 'integer', 'exists:periodos_escolares,id'],
            'titulo' => ['required', 'string', 'max:180'],
            'descripcion' => ['nullable', 'string', 'max:5000'],
            'instrucciones' => ['nullable', 'string', 'max:10000'],
            'fecha_inicio' => ['nullable', 'date'],
            'fecha_fin' => ['nullable', 'date', 'after_or_equal:fecha_inicio'],
            'cupos' => ['present', 'array'],
            'cupos.*.grado_id' => ['required', 'integer', 'distinct', 'exists:grados,id'],
            'cupos.*.cupos' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'cupos.*.activo' => ['required', 'boolean'],
        ];
    }
}
