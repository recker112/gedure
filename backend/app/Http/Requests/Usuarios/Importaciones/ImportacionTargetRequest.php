<?php

namespace App\Http\Requests\Usuarios\Importaciones;

use App\Models\Usuarios\Importacion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base de las acciones sobre `/importaciones/{id}`: resuelve la importación
 * antes de validar el cuerpo y responde 404 con el formato de la API si no
 * existe.
 */
class ImportacionTargetRequest extends FormRequest
{
    private ?Importacion $target = null;

    public function authorize(): bool
    {
        $this->target = Importacion::with('user')->find((int) $this->route('id'));

        if ($this->target === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('usuarios.importacion.no_encontrada'),
            ], 404));
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function target(): Importacion
    {
        return $this->target;
    }
}
