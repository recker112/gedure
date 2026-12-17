<?php

namespace App\Http\Requests\Academico\Planes;

use App\Models\Academico\PlanEstudio;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/planes-estudio/{id}`: resuelve el plan
 * antes de validar y responde 404 si no existe.
 */
class PlanEstudioTargetRequest extends FormRequest
{
    private ?PlanEstudio $target = null;

    public function authorize(): bool
    {
        $this->target = PlanEstudio::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.plan_no_encontrado'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): PlanEstudio
    {
        return $this->target;
    }
}
