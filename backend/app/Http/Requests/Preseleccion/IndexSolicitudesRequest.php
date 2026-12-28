<?php

namespace App\Http\Requests\Preseleccion;

use App\Enums\Preseleccion\EstadoSolicitud;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexSolicitudesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'convocatoria_id' => ['nullable', 'integer'],
            'grado_id' => ['nullable', 'integer'],
            'plan_estudio_id' => ['nullable', 'integer'],
            'estado' => ['nullable', Rule::enum(EstadoSolicitud::class)],
            'search' => ['nullable', 'string', 'max:120'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }
}
