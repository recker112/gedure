<?php

namespace App\Http\Requests\Academico\Planes;

use App\Models\Academico\Grado;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/grados/{id}`: resuelve el grado antes
 * de validar y responde 404 si no existe.
 */
class GradoTargetRequest extends FormRequest
{
    private ?Grado $target = null;

    public function authorize(): bool
    {
        $this->target = Grado::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.grado_no_encontrado'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Grado
    {
        return $this->target;
    }
}
