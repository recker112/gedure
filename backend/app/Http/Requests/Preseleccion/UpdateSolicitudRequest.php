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

class UpdateSolicitudRequest extends FormRequest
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
            'grado_id' => ['sometimes', 'required', 'integer', 'exists:grados,id'],

            // Aspirante
            'aspirante_nacionalidad' => ['sometimes', 'required', Rule::enum(Nacionalidad::class)],
            'aspirante_cedula' => ['sometimes', 'nullable', 'string', 'max:15', new Cedula(Estudiante::CEDULA_MAX_DIGITOS)],
            'aspirante_nombres' => ['sometimes', 'required', 'string', 'max:100'],
            'aspirante_apellidos' => ['sometimes', 'required', 'string', 'max:100'],
            'aspirante_fecha_nacimiento' => ['sometimes', 'required', 'date', 'before_or_equal:today'],
            'aspirante_sexo' => ['sometimes', 'required', Rule::enum(Sexo::class)],
            'aspirante_estado_nacimiento' => ['sometimes', 'nullable', 'string', 'max:30'],
            'aspirante_lugar_nacimiento' => ['sometimes', 'nullable', 'string', 'max:150'],
            'aspirante_lateralidad' => ['sometimes', 'nullable', Rule::enum(Lateralidad::class)],
            'aspirante_direccion' => ['sometimes', 'nullable', 'string', new Direccion],
            'aspirante_sector' => ['sometimes', 'nullable', Rule::enum(Sector::class)],
            'aspirante_tipo_vivienda' => ['sometimes', 'nullable', Rule::enum(TipoVivienda::class)],
            'aspirante_zona' => ['sometimes', 'nullable', Rule::enum(Zona::class)],
            'aspirante_condicion_vivienda' => ['sometimes', 'nullable', Rule::enum(CondicionVivienda::class)],
            'plantel_procedencia' => ['sometimes', 'nullable', 'string', 'max:180'],
            'ultimo_grado_cursado' => ['sometimes', 'nullable', 'string', 'max:80'],
            'observaciones_postulante' => ['sometimes', 'nullable', 'string', 'max:2000'],

            // Representante
            'representante_cedula' => ['sometimes', 'required', 'string', 'max:15', new Cedula],
            'representante_nombre' => ['sometimes', 'required', 'string', 'max:255'],
            'representante_email' => ['sometimes', 'required', 'string', 'email', 'max:255'],
            'representante_telefono' => ['sometimes', 'required', 'string', 'regex:'.Telefono::REGEX],
            'representante_sexo' => ['sometimes', 'nullable', Rule::enum(Sexo::class)],
            'representante_direccion' => ['sometimes', 'nullable', 'string', new Direccion],
            'parentesco' => ['sometimes', 'required', Rule::enum(Parentesco::class)],

            // Notas internas
            'observaciones_internas' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
