<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Models\Usuarios\Estudiante;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/estudiantes/{id}`: resuelve el estudiante antes
 * de validar el cuerpo y responde 404 con el formato de la API si no existe.
 */
class EstudianteTargetRequest extends FormRequest
{
    private ?Estudiante $target = null;

    public function authorize(): bool
    {
        $this->target = Estudiante::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('usuarios.estudiante_no_encontrado'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Estudiante
    {
        return $this->target;
    }
}
