<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Models\Academico\MateriaPendiente;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/materias-pendientes/{id}`.
 */
class MateriaPendienteTargetRequest extends FormRequest
{
    private ?MateriaPendiente $target = null;

    public function authorize(): bool
    {
        $this->target = MateriaPendiente::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.materia_pendiente_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): MateriaPendiente
    {
        return $this->target;
    }
}
