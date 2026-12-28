<?php

namespace App\Services\Usuarios\Importacion;

use App\Enums\Role;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Usuarios\Estudiante;
use App\Rules\Cedula;
use App\Rules\Direccion;
use App\Support\Telefono;
use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Mapeo de cabeceras (con alias del Excel anterior), normalización de celdas y
 * validación por fila de las importaciones (docs/fases/fase-1-usuarios.md §4.7).
 */
class NormalizadorImportacion
{
    /** Columnas del Excel anterior que se ignoran sin aviso. */
    private const COLUMNAS_IGNORADAS = ['nro', 'errores'];

    /** Roles permitidos en la importación de personal (nunca owner ni admin). */
    public const ROLES_PERSONAL = [Role::Profesor->value, Role::Representante->value];

    /**
     * Mapea las cabeceras leídas del archivo a índices de columnas canónicas.
     *
     * @param  list<array{clave: string, obligatoria: bool, alias: list<string>}>  $columnas
     * @param  array<int, mixed>  $cabecerasCrudas
     * @return array{
     *   mapa: array<int, string>,
     *   faltantes: list<string>,
     *   desconocidas: list<string>
     * }
     */
    public function mapearCabeceras(array $columnas, array $cabecerasCrudas): array
    {
        $diccionario = [];
        foreach ($columnas as $col) {
            $diccionario[$this->normalizarCabecera($col['clave'])] = $col['clave'];
            foreach ($col['alias'] as $alias) {
                $diccionario[$this->normalizarCabecera($alias)] = $col['clave'];
            }
        }

        $mapa = [];
        $encontradas = [];
        $desconocidas = [];

        foreach ($cabecerasCrudas as $indice => $valor) {
            $texto = trim((string) $valor);
            if ($texto === '') {
                continue;
            }

            $claveNorm = $this->normalizarCabecera($texto);

            if (isset($diccionario[$claveNorm])) {
                $canonica = $diccionario[$claveNorm];
                if (! isset($encontradas[$canonica])) {
                    $mapa[$indice] = $canonica;
                    $encontradas[$canonica] = true;
                }
            } elseif (! in_array($claveNorm, self::COLUMNAS_IGNORADAS, true)) {
                $desconocidas[] = $texto;
            }
        }

        $faltantes = [];
        foreach ($columnas as $col) {
            if ($col['obligatoria'] && ! isset($encontradas[$col['clave']])) {
                $faltantes[] = $col['clave'];
            }
        }

        return [
            'mapa' => $mapa,
            'faltantes' => $faltantes,
            'desconocidas' => array_values(array_unique($desconocidas)),
        ];
    }

    /**
     * Normaliza los valores de una fila mapeada por clave canónica.
     *
     * @param  array<string, mixed>  $cruda
     * @return array<string, mixed>
     */
    public function normalizarFila(TipoImportacion $tipo, array $cruda): array
    {
        if ($tipo === TipoImportacion::Personal) {
            $cedula = $this->textoLimpio($cruda['cedula'] ?? null);
            $telefono = $this->textoLimpio($cruda['telefono'] ?? null);
            $correo = $this->textoLimpio($cruda['correo'] ?? null);

            return [
                'cedula' => $cedula !== null ? Cedula::normalizar($cedula) : null,
                'nombre' => $this->textoLimpio($cruda['nombre'] ?? null),
                'correo' => $correo !== null ? mb_strtolower($correo) : null,
                'telefono' => $telefono !== null ? Telefono::normalizar($telefono) : null,
                'sexo' => $this->normalizarSexo($cruda['sexo'] ?? null),
                'rol' => $this->normalizarRol($cruda['rol'] ?? null),
            ];
        }

        $estCedula = $this->textoLimpio($cruda['estudiante_cedula'] ?? null);
        $repCedula = $this->textoLimpio($cruda['representante_cedula'] ?? null);
        $repCorreo = $this->textoLimpio($cruda['representante_correo'] ?? null);
        $repTelefono = $this->textoLimpio($cruda['representante_telefono'] ?? null);
        $estDireccion = $this->textoLimpio($cruda['estudiante_direccion'] ?? null);

        return [
            'estudiante_cedula' => $estCedula !== null ? Cedula::normalizar($estCedula) : null,
            'estudiante_nacionalidad' => $this->normalizarNacionalidad($cruda['estudiante_nacionalidad'] ?? null),
            'estudiante_nombres' => $this->textoLimpio($cruda['estudiante_nombres'] ?? null),
            'estudiante_apellidos' => $this->textoLimpio($cruda['estudiante_apellidos'] ?? null),
            'estudiante_fecha_nacimiento' => $this->normalizarFecha($cruda['estudiante_fecha_nacimiento'] ?? null),
            'estudiante_sexo' => $this->normalizarSexo($cruda['estudiante_sexo'] ?? null),
            'estudiante_direccion' => $estDireccion !== null ? Direccion::normalizar($estDireccion) : null,
            'representante_cedula' => $repCedula !== null ? Cedula::normalizar($repCedula) : null,
            'representante_nombre' => $this->textoLimpio($cruda['representante_nombre'] ?? null),
            'representante_correo' => $repCorreo !== null ? mb_strtolower($repCorreo) : null,
            'representante_telefono' => $repTelefono !== null ? Telefono::normalizar($repTelefono) : null,
            'representante_sexo' => $this->normalizarSexo($cruda['representante_sexo'] ?? null),
            'parentesco' => $this->normalizarParentesco($cruda['parentesco'] ?? null),
            'principal' => $this->normalizarBooleano($cruda['principal'] ?? null),
            'seccion' => $this->textoLimpio($cruda['seccion'] ?? null),
        ];
    }

    /**
     * Valida una fila ya normalizada con las reglas de formato/campo.
     *
     * @param  array<string, mixed>  $datos
     * @return array<string, list<string>>
     */
    public function validarFila(TipoImportacion $tipo, array $datos, bool $representanteExiste = false): array
    {
        if ($tipo === TipoImportacion::Personal) {
            $rules = [
                'cedula' => ['required', 'string', new Cedula],
                'nombre' => ['required', 'string', 'max:255'],
                'correo' => ['required', 'string', 'email', 'max:255'],
                'telefono' => ['nullable', 'string', 'regex:'.Telefono::REGEX],
                'sexo' => ['nullable', Rule::enum(Sexo::class)],
                'rol' => ['required', 'string', Rule::in(self::ROLES_PERSONAL)],
            ];

            $messages = [
                'sexo.Illuminate\Validation\Rules\Enum' => __('usuarios.importacion.sexo_invalido'),
                'rol.in' => __('usuarios.importacion.rol_invalido'),
            ];

            return $this->ejecutarValidador($datos, $rules, $messages);
        }

        $rules = [
            'estudiante_cedula' => ['required', 'string', 'max:15', new Cedula(Estudiante::CEDULA_MAX_DIGITOS)],
            'estudiante_nacionalidad' => ['required', Rule::enum(Nacionalidad::class)],
            'estudiante_nombres' => ['required', 'string', 'max:100'],
            'estudiante_apellidos' => ['required', 'string', 'max:100'],
            'estudiante_fecha_nacimiento' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'estudiante_sexo' => ['required', Rule::enum(Sexo::class)],
            'estudiante_direccion' => ['nullable', 'string', 'max:255'],
            'representante_cedula' => ['required', 'string', new Cedula],
            'representante_nombre' => ['required', 'string', 'max:255'],
            'representante_correo' => $representanteExiste
                ? ['nullable', 'string', 'email', 'max:255']
                : ['required', 'string', 'email', 'max:255'],
            'representante_telefono' => ['nullable', 'string', 'regex:'.Telefono::REGEX],
            'representante_sexo' => ['nullable', Rule::enum(Sexo::class)],
            'parentesco' => ['required', Rule::enum(Parentesco::class)],
            'principal' => ['required', 'boolean'],
            'seccion' => ['nullable', 'string', 'max:60'],
        ];

        $messages = [
            'estudiante_nacionalidad.Illuminate\Validation\Rules\Enum' => __('usuarios.importacion.nacionalidad_invalida'),
            'estudiante_fecha_nacimiento.date_format' => __('usuarios.importacion.fecha_invalida'),
            'estudiante_sexo.Illuminate\Validation\Rules\Enum' => __('usuarios.importacion.sexo_invalido'),
            'representante_correo.required' => __('usuarios.importacion.sin_correo'),
            'representante_sexo.Illuminate\Validation\Rules\Enum' => __('usuarios.importacion.sexo_invalido'),
            'parentesco.Illuminate\Validation\Rules\Enum' => __('usuarios.importacion.parentesco_invalido'),
            'principal.boolean' => __('usuarios.importacion.booleano_invalido'),
        ];

        return $this->ejecutarValidador($datos, $rules, $messages);
    }

    /**
     * @param  array<string, mixed>  $datos
     * @param  array<string, array<int, mixed>>  $rules
     * @param  array<string, string>  $messages
     * @return array<string, list<string>>
     */
    private function ejecutarValidador(array $datos, array $rules, array $messages): array
    {
        $validator = Validator::make($datos, $rules, $messages);

        if (! $validator->fails()) {
            return [];
        }

        $errores = [];
        foreach ($validator->errors()->messages() as $campo => $lista) {
            $errores[$campo] = array_values($lista);
        }

        return $errores;
    }

    private function normalizarCabecera(string $cabecera): string
    {
        $limpia = preg_replace('/^\xEF\xBB\xBF/', '', $cabecera) ?? $cabecera;
        $ascii = Str::lower(Str::ascii(trim($limpia)));

        return trim((string) preg_replace('/[\s\-]+/', '_', $ascii), '_');
    }

    private function textoLimpio(mixed $valor): ?string
    {
        if ($valor === null) {
            return null;
        }

        if (is_int($valor) || is_float($valor)) {
            $texto = is_float($valor) && floor($valor) === $valor
                ? sprintf('%.0f', $valor)
                : (string) $valor;
        } elseif (is_string($valor)) {
            $texto = $valor;
        } else {
            return null;
        }

        $limpio = trim((string) preg_replace('/\s+/u', ' ', $texto));

        return $limpio === '' ? null : $limpio;
    }

    private function normalizarNacionalidad(mixed $valor): string
    {
        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return Nacionalidad::Venezolana->value;
        }

        return match (Str::lower(Str::ascii($texto))) {
            'v', 'venezolana', 'venezolano' => Nacionalidad::Venezolana->value,
            'e', 'extranjera', 'extranjero' => Nacionalidad::Extranjera->value,
            default => strtoupper($texto),
        };
    }

    private function normalizarSexo(mixed $valor): ?string
    {
        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return null;
        }

        return match (Str::lower(Str::ascii($texto))) {
            'f', 'femenino', 'femenina', 'mujer' => Sexo::Femenino->value,
            'm', 'masculino', 'masculina', 'hombre' => Sexo::Masculino->value,
            default => strtoupper($texto),
        };
    }

    private function normalizarFecha(mixed $valor): ?string
    {
        if ($valor instanceof DateTimeInterface) {
            return CarbonImmutable::instance($valor)->format('Y-m-d');
        }

        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return null;
        }

        foreach (['d/m/Y', 'j/n/Y', 'd-m-Y', 'j-n-Y', 'Y-m-d', 'Y/m/d'] as $formato) {
            try {
                $fecha = CarbonImmutable::createFromFormat('!'.$formato, $texto);
                $errores = CarbonImmutable::getLastErrors();
                $sinAdvertencias = $errores === false || ($errores['warning_count'] === 0 && $errores['error_count'] === 0);

                if ($fecha !== false && $sinAdvertencias) {
                    return $fecha->format('Y-m-d');
                }
            } catch (\Throwable) {
                // Sigue probando formatos
            }
        }

        return $texto;
    }

    private function normalizarParentesco(mixed $valor): ?string
    {
        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return null;
        }

        $clave = Str::lower(Str::ascii($texto));
        $clave = trim((string) preg_replace('/\s+/', ' ', $clave));

        return match ($clave) {
            'madre', 'mama' => Parentesco::Madre->value,
            'padre', 'papa' => Parentesco::Padre->value,
            'abuelo', 'abuelo(a)' => Parentesco::Abuelo->value,
            'abuela', 'abuela(o)' => Parentesco::Abuela->value,
            'padrastro' => Parentesco::Padrastro->value,
            'madrastra', 'madastra' => Parentesco::Madrastra->value,
            'tio', 'tio(a)' => Parentesco::Tio->value,
            'tia', 'tia(o)' => Parentesco::Tia->value,
            'hermano', 'hermano(a)' => Parentesco::Hermano->value,
            'hermana', 'hermana(o)' => Parentesco::Hermana->value,
            'otro', 'otra' => Parentesco::Otro->value,
            default => $clave,
        };
    }

    private function normalizarBooleano(mixed $valor): mixed
    {
        if (is_bool($valor)) {
            return $valor;
        }

        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return false;
        }

        return match (Str::lower(Str::ascii($texto))) {
            'si', 's', 'true', '1', 'yes' => true,
            'no', 'n', 'false', '0' => false,
            default => $texto,
        };
    }

    private function normalizarRol(mixed $valor): ?string
    {
        $texto = $this->textoLimpio($valor);
        if ($texto === null) {
            return null;
        }

        return Str::lower(Str::ascii($texto));
    }
}
