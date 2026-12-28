<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ConciliacionArchivoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'cuenta_bancaria_id' => ['required', 'integer', 'exists:cuentas_bancarias,id'],
            'formato' => ['nullable', Rule::enum(FormatoEstadoCuenta::class)],
            // `extensions` (no `mimes`): el export `.xls` de Banco Bicentenario es HTML (`text/html`).
            'archivo' => ['required', 'file', 'max:10240', 'extensions:pdf,xlsx,xls,csv,txt'],
        ];
    }
}
