<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Enums\Usuarios\Parentesco;
use Illuminate\Validation\Rule;

/**
 * `POST /estudiantes/{id}/representantes` `{user_id, parentesco, principal?}`.
 */
class VincularRepresentanteRequest extends EstudianteTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'min:1'],
            'parentesco' => ['required', Rule::enum(Parentesco::class)],
            'principal' => ['sometimes', 'boolean'],
        ];
    }
}
