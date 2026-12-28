<?php

namespace App\Http\Requests\Notas\Carga;

use App\Models\Notas\NotaLapso;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base para acciones sobre `/notas/lapso/{id}`: resuelve la nota antes de validar.
 */
class NotaLapsoTargetRequest extends FormRequest
{
    private ?NotaLapso $target = null;

    public function authorize(): bool
    {
        $this->target = NotaLapso::find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('notas.nota_no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): NotaLapso
    {
        return $this->target;
    }
}
