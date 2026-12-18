<?php

namespace App\Http\Requests\Notas\Carga;

use App\Enums\Notas\NotaLiteral;
use Illuminate\Validation\Rule;

/**
 * `PATCH /notas/lapso/{id}/corregir`: corrección post-cierre con motivo obligatorio.
 */
class CorregirNotaLapsoRequest extends NotaLapsoTargetRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('motivo'))) {
            $this->merge(['motivo' => trim($this->input('motivo'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'nota_numerica' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:20'],
            'nota_literal' => ['sometimes', 'nullable', 'string', Rule::enum(NotaLiteral::class)],
            'descripcion' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'motivo' => ['required', 'string', 'min:5', 'max:255'],
        ];
    }
}
