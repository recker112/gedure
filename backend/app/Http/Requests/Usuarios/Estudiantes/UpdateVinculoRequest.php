<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Enums\Usuarios\Parentesco;
use Illuminate\Validation\Rule;

/**
 * `PATCH /estudiantes/{id}/representantes/{userId}` `{parentesco?, principal?}`.
 */
class UpdateVinculoRequest extends EstudianteTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'parentesco' => ['sometimes', 'required', Rule::enum(Parentesco::class)],
            'principal' => ['sometimes', 'boolean'],
        ];
    }
}
