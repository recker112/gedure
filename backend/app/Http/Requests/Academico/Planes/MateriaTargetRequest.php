<?php

namespace App\Http\Requests\Academico\Planes;

use App\Models\Academico\Materia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/materias/{id}`: resuelve la materia
 * antes de validar y responde 404 si no existe.
 */
class MateriaTargetRequest extends FormRequest
{
    private ?Materia $target = null;

    public function authorize(): bool
    {
        $this->target = Materia::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.materia_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Materia
    {
        return $this->target;
    }
}
