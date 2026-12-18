<?php

namespace App\Http\Requests\Notas\Carga;

use App\Models\Academico\Seccion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * `GET /notas/secciones/{seccionId}/historial`: filtros opcionales y cursor.
 */
class IndexHistorialNotasRequest extends FormRequest
{
    private ?Seccion $seccionTarget = null;

    public function authorize(): bool
    {
        $this->seccionTarget = Seccion::find((int) $this->route('seccionId'));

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
        return [
            'materia_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'lapso_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'inscripcion_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
            'cursor' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    public function seccion(): Seccion
    {
        return $this->seccionTarget;
    }
}
