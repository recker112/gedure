<?php

namespace App\Http\Requests\Notas;

use App\Models\Academico\Seccion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base para endpoints de cierre/sábana sobre `/notas/secciones/{seccionId}`.
 */
class SeccionNotasTargetRequest extends FormRequest
{
    private ?Seccion $seccionTarget = null;

    public function authorize(): bool
    {
        $this->seccionTarget = Seccion::query()
            ->with(['periodoEscolar', 'grado.planEstudio'])
            ->find((int) $this->route('seccionId'));

        if ($this->seccionTarget === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.seccion_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function seccion(): Seccion
    {
        return $this->seccionTarget;
    }
}
