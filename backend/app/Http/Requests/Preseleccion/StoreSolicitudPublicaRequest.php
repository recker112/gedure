<?php

namespace App\Http\Requests\Preseleccion;

use App\Enums\Usuarios\CondicionVivienda;
use App\Enums\Usuarios\Lateralidad;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\Sector;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoVivienda;
use App\Enums\Usuarios\Zona;
use App\Models\Usuarios\Estudiante;
use App\Rules\Cedula;
use App\Rules\Direccion;
use App\Support\Telefono;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSolicitudPublicaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('aspirante_cedula') && is_string($this->input('aspirante_cedula'))) {
            $limpio = trim($this->input('aspirante_cedula'));
            $normalizado['aspirante_cedula'] = $limpio === '' ? null : Cedula::normalizar($limpio);
        }
        if ($this->has('aspirante_nacionalidad') && is_string($this->input('aspirante_nacionalidad'))) {
            $normalizado['aspirante_nacionalidad'] = strtoupper(trim($this->input('aspirante_nacionalidad')));
        }
        if ($this->has('aspirante_direccion')) {
            $normalizado['aspirante_direccion'] = Direccion::normalizar($this->input('aspirante_direccion'));
        }
        if ($this->has('representante_cedula')) {
            $normalizado['representante_cedula'] = Cedula::normalizar($this->input('representante_cedula'));
        }
        if ($this->has('representante_telefono')) {
            $normalizado['representante_telefono'] = Telefono::normalizar($this->input('representante_telefono'));
        }
        if ($this->has('representante_direccion')) {
            $normalizado['representante_direccion'] = Direccion::normalizar($this->input('representante_direccion'));
        }
        if ($this->has('representante_email') && is_string($this->input('representante_email'))) {
            $normalizado['representante_email'] = strtolower(trim($this->input('representante_email')));
        }

        if ($normalizado !== []) {
            $this->merge($normalizado);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'grado_id' => ['required', 'integer', 'exists:grados,id'],

            // Aspirante
            'aspirante_nacionalidad' => ['sometimes', 'required', Rule::enum(Nacionalidad::class)],
            'aspirante_cedula' => ['nullable', 'string', 'max:15', new Cedula(Estudiante::CEDULA_MAX_DIGITOS)],
            'aspirante_nombres' => ['required', 'string', 'max:100'],
            'aspirante_apellidos' => ['required', 'string', 'max:100'],
            'aspirante_fecha_nacimiento' => ['required', 'date', 'before_or_equal:today'],
            'aspirante_sexo' => ['required', Rule::enum(Sexo::class)],
            'aspirante_estado_nacimiento' => ['nullable', 'string', 'max:30'],
            'aspirante_lugar_nacimiento' => ['nullable', 'string', 'max:150'],
            'aspirante_lateralidad' => ['nullable', Rule::enum(Lateralidad::class)],
            'aspirante_direccion' => ['nullable', 'string', new Direccion],
            'aspirante_sector' => ['nullable', Rule::enum(Sector::class)],
            'aspirante_tipo_vivienda' => ['nullable', Rule::enum(TipoVivienda::class)],
            'aspirante_zona' => ['nullable', Rule::enum(Zona::class)],
            'aspirante_condicion_vivienda' => ['nullable', Rule::enum(CondicionVivienda::class)],
            'plantel_procedencia' => ['nullable', 'string', 'max:180'],
            'ultimo_grado_cursado' => ['nullable', 'string', 'max:80'],
            'observaciones_postulante' => ['nullable', 'string', 'max:2000'],

            // Representante
            'representante_cedula' => ['required', 'string', 'max:15', new Cedula],
            'representante_nombre' => ['required', 'string', 'max:255'],
            'representante_email' => ['required', 'string', 'email', 'max:255'],
            'representante_telefono' => ['required', 'string', 'regex:'.Telefono::REGEX],
            'representante_sexo' => ['nullable', Rule::enum(Sexo::class)],
            'representante_direccion' => ['nullable', 'string', new Direccion],
            'parentesco' => ['required', Rule::enum(Parentesco::class)],

            // Campo honeypot: si llega con valor, el servicio descarta silenciosamente.
            'website' => ['nullable', 'string', 'max:255'],
        ];
    }
}
