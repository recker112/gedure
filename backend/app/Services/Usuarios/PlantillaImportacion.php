<?php

namespace App\Services\Usuarios;

use App\Enums\Role;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Importacion;
use App\Rules\Cedula;
use App\Rules\Direccion;
use App\Support\Telefono;
use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\CSV\Options as CsvWriterOptions;
use OpenSpout\Writer\CSV\Writer as CsvWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Fuente única de las plantillas de importación (docs/fases/fase-1-usuarios.md
 * §4.7): define columnas, alias del Excel anterior, fila de ejemplo, generación
 * de plantillas XLSX/CSV, mapeo de cabeceras, normalización, validación por
 * fila y exportación del CSV de errores.
 */
class PlantillaImportacion
{
    /** Columnas del Excel anterior que se ignoran sin aviso (curso: fase 2). */
    private const COLUMNAS_IGNORADAS = ['nro', 'curso', 'errores'];

    /** Roles permitidos en la importación de personal (nunca owner ni admin). */
    public const ROLES_PERSONAL = [Role::Profesor->value, Role::Representante->value];

    /**
     * Definición de columnas por tipo de importación.
     *
     * @return list<array{
     *   clave: string,
     *   obligatoria: bool,
     *   texto: bool,
     *   reglas: string,
     *   valores: string,
     *   ejemplo: string,
     *   alias: list<string>
     * }>
     */
    public function columnas(TipoImportacion $tipo): array
    {
        return match ($tipo) {
            TipoImportacion::RepresentantesEstudiantes => [
                [
                    'clave' => 'estudiante_cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 12 dígitos, prefijo E opcional para extranjeros (admite cédula escolar)',
                    'valores' => '12345678, 11212345678, E84123456',
                    'ejemplo' => '11212345678',
                    'alias' => ['nced'],
                ],
                [
                    'clave' => 'estudiante_nacionalidad',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Por defecto V si se deja vacío',
                    'valores' => 'V, E',
                    'ejemplo' => 'V',
                    'alias' => [],
                ],
                [
                    'clave' => 'estudiante_nombres',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 100 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Sofía Valentina',
                    'alias' => ['nomalum'],
                ],
                [
                    'clave' => 'estudiante_apellidos',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 100 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Pérez Gómez',
                    'alias' => ['apelalum'],
                ],
                [
                    'clave' => 'estudiante_fecha_nacimiento',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Formato dd/mm/aaaa o fecha de Excel (no futura)',
                    'valores' => 'dd/mm/aaaa',
                    'ejemplo' => '15/03/2012',
                    'alias' => ['fnac'],
                ],
                [
                    'clave' => 'estudiante_sexo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'F',
                    'alias' => ['sexo'],
                ],
                [
                    'clave' => 'estudiante_direccion',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Texto, máximo 255 caracteres',
                    'valores' => 'Dirección de domicilio',
                    'ejemplo' => 'Av. Bolívar, Casa 12, Sector Centro',
                    'alias' => ['direcc'],
                ],
                [
                    'clave' => 'representante_cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 10 dígitos, prefijo E opcional para extranjeros',
                    'valores' => '12345678, E84123456',
                    'ejemplo' => '14567890',
                    'alias' => ['cedrepre'],
                ],
                [
                    'clave' => 'representante_nombre',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Nombre completo, máximo 255 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'María Elena Gómez',
                    'alias' => [],
                ],
                [
                    'clave' => 'representante_correo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Correo válido y único por cuenta (obligatorio para crear la cuenta)',
                    'valores' => 'correo@ejemplo.com',
                    'ejemplo' => 'maria.gomez@ejemplo.com',
                    'alias' => ['email'],
                ],
                [
                    'clave' => 'representante_telefono',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Teléfono venezolano (se normaliza a 0412-1234567)',
                    'valores' => '0412-1234567',
                    'ejemplo' => '0412-5551234',
                    'alias' => ['telerepre'],
                ],
                [
                    'clave' => 'representante_sexo',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'F',
                    'alias' => ['sexrepre'],
                ],
                [
                    'clave' => 'parentesco',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Relación con el estudiante',
                    'valores' => implode(', ', array_map(fn (Parentesco $p) => $p->value, Parentesco::cases())),
                    'ejemplo' => 'madre',
                    'alias' => ['parentes'],
                ],
                [
                    'clave' => 'principal',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Por defecto no; como mucho un si por estudiante',
                    'valores' => 'si, no',
                    'ejemplo' => 'si',
                    'alias' => [],
                ],
            ],
            TipoImportacion::Personal => [
                [
                    'clave' => 'cedula',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => '5 a 10 dígitos, prefijo E opcional para extranjeros',
                    'valores' => '12345678, E84123456',
                    'ejemplo' => '16789012',
                    'alias' => ['nced'],
                ],
                [
                    'clave' => 'nombre',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Nombre completo, máximo 255 caracteres',
                    'valores' => 'Cualquier texto',
                    'ejemplo' => 'Carlos Eduardo Rivas',
                    'alias' => [],
                ],
                [
                    'clave' => 'correo',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Correo válido y único por cuenta',
                    'valores' => 'correo@ejemplo.com',
                    'ejemplo' => 'carlos.rivas@ejemplo.com',
                    'alias' => ['email'],
                ],
                [
                    'clave' => 'telefono',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'Teléfono venezolano (se normaliza a 0412-1234567)',
                    'valores' => '0412-1234567',
                    'ejemplo' => '0414-5559876',
                    'alias' => [],
                ],
                [
                    'clave' => 'sexo',
                    'obligatoria' => false,
                    'texto' => true,
                    'reglas' => 'F o M (acepta Femenino/Masculino)',
                    'valores' => 'F, M',
                    'ejemplo' => 'M',
                    'alias' => [],
                ],
                [
                    'clave' => 'rol',
                    'obligatoria' => true,
                    'texto' => true,
                    'reglas' => 'Rol a asignar (nunca owner ni admin)',
                    'valores' => implode(', ', self::ROLES_PERSONAL),
                    'ejemplo' => 'profesor',
                    'alias' => [],
                ],
            ],
        };
    }

    /** @return list<string> */
    public function cabeceras(TipoImportacion $tipo): array
    {
        return array_map(fn (array $col) => $col['clave'], $this->columnas($tipo));
    }

    /** @return list<string> */
    public function cabecerasObligatorias(TipoImportacion $tipo): array
    {
        $obligatorias = [];

        foreach ($this->columnas($tipo) as $col) {
            if ($col['obligatoria']) {
                $obligatorias[] = $col['clave'];
            }
        }

        return $obligatorias;
    }

    /**
     * Fila de ejemplo normalizada: si una fila subida coincide exactamente con
     * ella, se omite silenciosamente por si el usuario olvidó borrarla.
     *
     * @return array<string, mixed>
     */
    public function filaEjemploNormalizada(TipoImportacion $tipo): array
    {
        $cruda = [];
        foreach ($this->columnas($tipo) as $col) {
            $cruda[$col['clave']] = $col['ejemplo'];
        }

        return $this->normalizarFila($tipo, $cruda);
    }

    /** @param array<string, mixed> $normalizada */
    public function esFilaEjemplo(TipoImportacion $tipo, array $normalizada): bool
    {
        return $normalizada === $this->filaEjemploNormalizada($tipo);
    }

    /**
     * Descarga la plantilla del tipo dado en `.xlsx` (hojas `Datos` e
     * `Instrucciones`) o `.csv` (UTF-8 con BOM y separador `;`).
     */
    public function descargarPlantilla(TipoImportacion $tipo, string $formato = 'xlsx'): StreamedResponse
    {
        $nombre = "plantilla_{$tipo->value}.{$formato}";

        if ($formato === 'csv') {
            return response()->streamDownload(function () use ($tipo) {
                $writer = new CsvWriter(new CsvWriterOptions(
                    FIELD_DELIMITER: ';',
                    SHOULD_ADD_BOM: true,
                ));
                $writer->openToFile('php://output');

                $columnas = $this->columnas($tipo);
                $writer->addRow(Row::fromValues(
                    array_map(fn (array $c) => $c['clave'], $columnas),
                    detectFormulas: false,
                ));
                $writer->addRow(Row::fromValues(
                    array_map(fn (array $c) => $c['ejemplo'], $columnas),
                    detectFormulas: false,
                ));

                $writer->close();
            }, $nombre, [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        return response()->streamDownload(function () use ($tipo) {
            $writer = new XlsxWriter;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Datos');

            $columnas = $this->columnas($tipo);
            $estiloOblig = new Style(fontBold: true, format: '@');
            $estiloOpcional = new Style(fontBold: false, format: '@');
            $estiloTexto = new Style(format: '@');

            $celdasCabecera = array_map(
                fn (array $c) => Cell::fromValue($c['clave'], $c['obligatoria'] ? $estiloOblig : $estiloOpcional),
                $columnas,
            );
            $writer->addRow(new Row($celdasCabecera));

            $celdasEjemplo = array_map(
                fn (array $c) => Cell::fromValue($c['ejemplo'], $c['texto'] ? $estiloTexto : null),
                $columnas,
            );
            $writer->addRow(new Row($celdasEjemplo));

            // Hoja Instrucciones
            $writer->addNewSheetAndMakeItCurrent()->setName('Instrucciones');
            $writer->addRow(Row::fromValuesWithStyle(
                ['Columna', 'Obligatoria', 'Formato / Reglas', 'Valores admitidos', 'Ejemplo'],
                new Style(fontBold: true),
                detectFormulas: false,
            ));

            foreach ($columnas as $col) {
                $writer->addRow(Row::fromValues([
                    $col['clave'],
                    $col['obligatoria'] ? 'Sí' : 'No',
                    $col['reglas'],
                    $col['valores'],
                    $col['ejemplo'],
                ], detectFormulas: false));
            }

            $writer->close();
        }, $nombre, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /**
     * Exporta `.csv` (UTF-8 con BOM, `;`) con las filas `error` y `fallida`,
     * sus datos en formato de plantilla y la columna `errores` al final, listo
     * para corregir y volver a subir.
     */
    public function descargarErrores(Importacion $importacion): StreamedResponse
    {
        $nombre = "errores_importacion_{$importacion->id}.csv";
        $columnas = $this->cabeceras($importacion->tipo);

        return response()->streamDownload(function () use ($importacion, $columnas) {
            $writer = new CsvWriter(new CsvWriterOptions(
                FIELD_DELIMITER: ';',
                SHOULD_ADD_BOM: true,
            ));
            $writer->openToFile('php://output');

            $writer->addRow(Row::fromValues([...$columnas, 'errores'], detectFormulas: false));

            $importacion->filas()
                ->whereIn('estado', [EstadoFilaImportacion::Error->value, EstadoFilaImportacion::Fallida->value])
                ->orderBy('numero')
                ->chunk(200, function ($filas) use ($writer, $columnas) {
                    foreach ($filas as $fila) {
                        $datos = is_array($fila->datos) ? $fila->datos : [];
                        $valores = array_map(
                            fn (string $col) => $this->formatearParaCsv($col, $datos[$col] ?? null),
                            $columnas,
                        );
                        $valores[] = $this->resumirErrores($fila->errores);

                        $writer->addRow(Row::fromValues($valores, detectFormulas: false));
                    }
                });

            $writer->close();
        }, $nombre, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Mapea las cabeceras leídas del archivo a índices de columnas canónicas.
     *
     * @param  array<int, mixed>  $cabecerasCrudas
     * @return array{
     *   mapa: array<int, string>,
     *   faltantes: list<string>,
     *   desconocidas: list<string>
     * }
     */
    public function mapearCabeceras(TipoImportacion $tipo, array $cabecerasCrudas): array
    {
        $diccionario = [];
        foreach ($this->columnas($tipo) as $col) {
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
                // Si viene repetida (p. ej. alias + canónica), conserva la primera
                if (! isset($encontradas[$canonica])) {
                    $mapa[$indice] = $canonica;
                    $encontradas[$canonica] = true;
                }
            } elseif (! in_array($claveNorm, self::COLUMNAS_IGNORADAS, true)) {
                $desconocidas[] = $texto;
            }
        }

        $faltantes = [];
        foreach ($this->columnas($tipo) as $col) {
            // `representante_correo` es obligatorio para crear la cuenta, pero
            // si el archivo no trae la columna igual debe detectarse como faltante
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
        ];
    }

    /**
     * Valida una fila ya normalizada con las reglas de formato/campo.
     * Las comprobaciones contra BD y entre filas las añade `ValidarImportacion`.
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
        // Elimina BOM UTF-8 si viene pegado en la primera celda de un CSV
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
            // Evita notación científica en cédulas largas leídas como número desde Excel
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

        // Devuelve el texto original para que falle la regla `date_format:Y-m-d`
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

    private function formatearParaCsv(string $columna, mixed $valor): string
    {
        if ($valor === null) {
            return '';
        }

        if ($columna === 'principal' && is_bool($valor)) {
            return $valor ? 'si' : 'no';
        }

        if ($columna === 'estudiante_fecha_nacimiento' && is_string($valor) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $valor) === 1) {
            $fecha = CarbonImmutable::createFromFormat('!Y-m-d', $valor);

            return $fecha !== false ? $fecha->format('d/m/Y') : $valor;
        }

        return is_scalar($valor) ? (string) $valor : '';
    }

    /** @param array<string, list<string>>|null $errores */
    private function resumirErrores(?array $errores): string
    {
        if ($errores === null || $errores === []) {
            return '';
        }

        $partes = [];
        foreach ($errores as $campo => $mensajes) {
            foreach ($mensajes as $msg) {
                $partes[] = "{$campo}: {$msg}";
            }
        }

        return implode(' | ', $partes);
    }
}
