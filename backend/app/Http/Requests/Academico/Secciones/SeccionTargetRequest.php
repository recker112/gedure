<?php

namespace App\Http\Requests\Academico\Secciones;

use App\Models\Academico\Seccion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/secciones/{id}`: resuelve la sección
 * antes de validar y responde 404 si no existe.
 */
class SeccionTargetRequest extends FormRequest
{
    private ?Seccion $target = null;

    public function authorize(): bool
    {
        $this->target = Seccion::find((int) $this->route('id'));

        if ($this->target === null) {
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

    public function target(): Seccion
    {
        return $this->target;
    }
}
