<?php

namespace App\Http\Requests\Documentos\Plantel;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Actualización de los datos institucionales y autoridades del plantel
 * (`PUT /documentos/plantel`, docs/fases/fase-4-documentos.md §7.1).
 */
class UpdatePlantelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:160'],
            'nombre_corto' => ['required', 'string', 'max:80'],
            'codigo_dea' => ['nullable', 'string', 'max:30'],
            'rif' => ['nullable', 'string', 'max:25'],
            'dependencia' => ['required', 'string', 'max:40'],
            'entidad_federal' => ['nullable', 'string', 'max:80'],
            'municipio' => ['nullable', 'string', 'max:80'],
            'parroquia' => ['nullable', 'string', 'max:80'],
            'ciudad' => ['nullable', 'string', 'max:80'],
            'zona_educativa' => ['nullable', 'string', 'max:120'],
            'direccion' => ['nullable', 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'max:40'],
            'correo' => ['nullable', 'email', 'max:120'],
            'director_nombre' => ['nullable', 'string', 'max:120'],
            'director_cedula' => ['nullable', 'string', 'max:25'],
            'coordinador_evaluacion_nombre' => ['nullable', 'string', 'max:120'],
            'coordinador_evaluacion_cedula' => ['nullable', 'string', 'max:25'],
        ];
    }
}
