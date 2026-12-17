<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Models\Academico\Inscripcion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/inscripciones/{id}`: resuelve la
 * inscripción antes de validar y responde 404 si no existe.
 */
class InscripcionTargetRequest extends FormRequest
{
    private ?Inscripcion $target = null;

    public function authorize(): bool
    {
        $this->target = Inscripcion::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.inscripcion_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Inscripcion
    {
        return $this->target;
    }
}
