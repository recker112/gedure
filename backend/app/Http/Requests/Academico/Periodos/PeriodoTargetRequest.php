<?php

namespace App\Http\Requests\Academico\Periodos;

use App\Models\Academico\PeriodoEscolar;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/periodos/{id}`: resuelve el periodo
 * antes de validar el cuerpo y responde 404 con el formato de la API si no existe.
 */
class PeriodoTargetRequest extends FormRequest
{
    private ?PeriodoEscolar $target = null;

    public function authorize(): bool
    {
        $this->target = PeriodoEscolar::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.periodo_no_encontrado'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): PeriodoEscolar
    {
        return $this->target;
    }
}
