<?php

namespace App\Http\Requests\Notas\Cuaderno;

use App\Models\Notas\EvaluacionParcial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base para acciones sobre `/notas/cuaderno/evaluaciones/{id}`.
 */
class EvaluacionParcialTargetRequest extends FormRequest
{
    private ?EvaluacionParcial $target = null;

    public function authorize(): bool
    {
        $this->target = EvaluacionParcial::query()
            ->with(['seccion.grado.planEstudio', 'seccion.periodoEscolar', 'materia', 'lapso'])
            ->find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('notas.evaluacion_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): EvaluacionParcial
    {
        return $this->target;
    }
}
