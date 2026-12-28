<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Enums\Usuarios\Parentesco;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `POST /estudiantes`: campos de §2.3 más `representantes?: [{user_id, parentesco, principal}]`.
 */
class StoreEstudianteRequest extends FormRequest
{
    use ReglasEstudiante;

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            ...$this->reglasEstudiante(),
            'representantes' => ['sometimes', 'array', 'max:10'],
            'representantes.*.user_id' => ['required', 'integer', Rule::exists('users', 'id')],
            'representantes.*.parentesco' => ['required', Rule::enum(Parentesco::class)],
            'representantes.*.principal' => ['sometimes', 'boolean'],
        ];
    }
}
