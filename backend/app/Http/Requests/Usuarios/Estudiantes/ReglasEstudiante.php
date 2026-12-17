<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Enums\Usuarios\CondicionVivienda;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Lateralidad;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Sector;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoVivienda;
use App\Enums\Usuarios\Zona;
use App\Models\Usuarios\Estudiante;
use App\Rules\Cedula;
use App\Rules\Direccion;
use Illuminate\Validation\Rule;

/**
 * Reglas y normalización compartidas entre el alta (`StoreEstudianteRequest`) y
 * la edición (`UpdateEstudianteRequest`), docs/fases/fase-1-usuarios.md §2.3 y §4.5.
 */
trait ReglasEstudiante
{
    /** Normaliza cédula, nacionalidad y dirección antes de validar. */
    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('cedula')) {
            $normalizado['cedula'] = Cedula::normalizar($this->input('cedula'));
        }
        if ($this->has('nacionalidad') && is_string($this->input('nacionalidad'))) {
            $normalizado['nacionalidad'] = strtoupper(trim($this->input('nacionalidad')));
        }
        if ($this->has('direccion')) {
            $normalizado['direccion'] = Direccion::normalizar($this->input('direccion'));
        }

        $this->merge($normalizado);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function reglasEstudiante(?int $ignorar = null, bool $requeridos = true): array
    {
        $obligatorio = $requeridos ? ['required'] : ['sometimes', 'required'];

        return [
            'cedula' => [
                ...$obligatorio,
                'string',
                'max:15',
                new Cedula(Estudiante::CEDULA_MAX_DIGITOS),
                Rule::unique('estudiantes', 'cedula')->ignore($ignorar),
            ],
            'nacionalidad' => ['sometimes', 'required', Rule::enum(Nacionalidad::class)],
            'nombres' => [...$obligatorio, 'string', 'max:100'],
            'apellidos' => [...$obligatorio, 'string', 'max:100'],
            'fecha_nacimiento' => [...$obligatorio, 'date', 'before_or_equal:today'],
            'sexo' => [...$obligatorio, Rule::enum(Sexo::class)],
            'estado_nacimiento' => ['nullable', 'string', 'max:30'],
            'lugar_nacimiento' => ['nullable', 'string', 'max:150'],
            'lateralidad' => ['nullable', Rule::enum(Lateralidad::class)],
            'direccion' => ['nullable', 'string', new Direccion],
            'sector' => ['nullable', Rule::enum(Sector::class)],
            'tipo_vivienda' => ['nullable', Rule::enum(TipoVivienda::class)],
            'zona' => ['nullable', Rule::enum(Zona::class)],
            'condicion_vivienda' => ['nullable', Rule::enum(CondicionVivienda::class)],
            'becado' => ['nullable', 'boolean'],
            'alojado' => ['nullable', 'boolean'],
            'estado' => ['sometimes', 'required', Rule::enum(EstadoEstudiante::class)],
            'observaciones' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
