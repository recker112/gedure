<?php

namespace App\Http\Requests\Notas\Cierre;

use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

/**
 * `PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision`.
 */
class GuardarRevisionRequest extends FormRequest
{
    private ?Inscripcion $inscripcionTarget = null;

    private ?Materia $materiaTarget = null;

    public function authorize(): bool
    {
        $this->inscripcionTarget = Inscripcion::find((int) $this->route('inscripcionId'));
        if ($this->inscripcionTarget === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.inscripcion_no_encontrada'),
            ], 404));
        }

        $this->materiaTarget = Materia::find((int) $this->route('materiaId'));
        if ($this->materiaTarget === null) {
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
        return [
            'forma' => ['required', 'integer', Rule::in([1, 2])],
            'nota_numerica' => ['required', 'integer', 'min:1', 'max:20'],
            'fecha' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'observaciones' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    public function inscripcion(): Inscripcion
    {
        return $this->inscripcionTarget;
    }

    public function materia(): Materia
    {
        return $this->materiaTarget;
    }
}
