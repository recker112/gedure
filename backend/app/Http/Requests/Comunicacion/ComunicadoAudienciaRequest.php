<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\TipoAudiencia;
use App\Enums\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ComunicadoAudienciaRequest extends FormRequest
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
            'audiencia_tipo' => ['required', Rule::enum(TipoAudiencia::class)],
            'audiencia_config' => ['nullable', 'array'],
            ...self::reglasConfiguracion($tipo),
        ];
    }

    /** @return array<string, list<mixed>> */
    public static function reglasConfiguracion(?TipoAudiencia $tipo): array
    {
        return match ($tipo) {
            TipoAudiencia::Roles => [
                'audiencia_config' => ['required', 'array'],
                'audiencia_config.roles' => ['required', 'array', 'min:1'],
                'audiencia_config.roles.*' => ['required', 'string', Rule::in(Role::values())],
            ],
            TipoAudiencia::Plan => [
                'audiencia_config' => ['required', 'array'],
                'audiencia_config.plan_id' => ['required', 'integer', 'exists:planes_estudio,id'],
                'audiencia_config.periodo_id' => ['nullable', 'integer', 'exists:periodos_escolares,id'],
            ],
            TipoAudiencia::Grado => [
                'audiencia_config' => ['required', 'array'],
                'audiencia_config.grado_id' => ['required', 'integer', 'exists:grados,id'],
                'audiencia_config.periodo_id' => ['nullable', 'integer', 'exists:periodos_escolares,id'],
            ],
            TipoAudiencia::Seccion => [
                'audiencia_config' => ['required', 'array'],
                'audiencia_config.seccion_ids' => ['required', 'array', 'min:1'],
                'audiencia_config.seccion_ids.*' => ['required', 'integer', 'exists:secciones,id'],
            ],
            default => [],
        };
    }
}
