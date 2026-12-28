<?php

namespace App\Http\Requests\Preseleccion;

use App\Models\Usuarios\Estudiante;
use App\Rules\Cedula;
use Illuminate\Foundation\Http\FormRequest;

class AceptarSolicitudRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('aspirante_cedula') && is_string($this->input('aspirante_cedula'))) {
            $limpio = trim($this->input('aspirante_cedula'));
            $this->merge([
                'aspirante_cedula' => $limpio === '' ? null : Cedula::normalizar($limpio),
            ]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'aspirante_cedula' => ['nullable', 'string', 'max:15', new Cedula(Estudiante::CEDULA_MAX_DIGITOS)],
            'seccion_id' => ['nullable', 'integer', 'exists:secciones,id'],
            'enviar_activacion' => ['sometimes', 'boolean'],
            'forzar_cupo' => ['sometimes', 'boolean'],
            'mensaje_representante' => ['nullable', 'string', 'max:2000'],
            'observaciones_internas' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
