<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\PrioridadComunicado;
use App\Enums\Comunicacion\TipoAudiencia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveComunicadoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tipo = TipoAudiencia::tryFrom((string) $this->input('audiencia_tipo'));

        return [
            'titulo' => ['required', 'string', 'max:180'],
            'cuerpo' => ['required', 'string', 'max:20000'],
            'prioridad' => ['required', Rule::enum(PrioridadComunicado::class)],
            'audiencia_tipo' => ['required', Rule::enum(TipoAudiencia::class)],
            'audiencia_config' => ['nullable', 'array'],
            'enviar_correo' => ['sometimes', 'boolean'],
            ...ComunicadoAudienciaRequest::reglasConfiguracion($tipo),
        ];
    }
}
