<?php

namespace App\Http\Requests\Usuarios\Importaciones;

/** Validación de `POST /importaciones/{id}/confirmar`. */
class ConfirmarImportacionRequest extends ImportacionTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'actualizar_existentes' => ['sometimes', 'boolean'],
            'enviar_activacion' => ['sometimes', 'boolean'],
        ];
    }
}
