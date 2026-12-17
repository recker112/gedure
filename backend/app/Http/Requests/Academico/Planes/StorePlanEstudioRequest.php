<?php

namespace App\Http\Requests\Academico\Planes;

use App\Enums\Academico\NivelEducativo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `POST /academico/planes-estudio`.
 */
class StorePlanEstudioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $cambios = [];
        if (is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if (is_string($this->input('codigo_ministerio'))) {
            $cambios['codigo_ministerio'] = mb_strtoupper(trim($this->input('codigo_ministerio')));
        }
        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'nombre' => ['required', 'string', 'max:100', Rule::unique('planes_estudio', 'nombre')],
            'codigo_ministerio' => ['required', 'string', 'max:30', Rule::unique('planes_estudio', 'codigo_ministerio')],
            'nivel' => ['required', Rule::enum(NivelEducativo::class)],
            'crear_grados_plantilla' => ['sometimes', 'boolean'],
        ];
    }
}
