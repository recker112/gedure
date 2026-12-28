<?php

namespace App\Http\Requests\Academico\Periodos;

use App\Models\Academico\Lapso;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/academico/lapsos/{id}`: resuelve el lapso antes
 * de validar el cuerpo y responde 404 con el formato de la API si no existe.
 */
class LapsoTargetRequest extends FormRequest
{
    private ?Lapso $target = null;

    public function authorize(): bool
    {
        $this->target = Lapso::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('academico.lapso_no_encontrado'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Lapso
    {
        return $this->target;
    }
}
