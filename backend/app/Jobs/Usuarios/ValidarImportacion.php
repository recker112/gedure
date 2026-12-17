<?php

namespace App\Jobs\Usuarios;

use App\Enums\QueueName;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Importacion;
use App\Models\Usuarios\ImportacionFila;
use App\Services\Usuarios\PlantillaImportacion;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Reader\CSV\Options as CsvReaderOptions;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;
use Throwable;

/**
 * Job de validación de una importación (cola `default`,
 * docs/fases/fase-1-usuarios.md §4.7): lee el archivo en streaming con
 * OpenSpout, normaliza y valida cada fila contra las reglas de
 * `PlantillaImportacion`, contra la BD y entre filas del mismo archivo, y
 * persiste `importacion_filas` + `resumen` sin modificar usuarios ni
 * estudiantes.
 */
#[Queue(QueueName::Default)]
class ValidarImportacion implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public readonly int $importacionId) {}

    public function handle(PlantillaImportacion $plantilla): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion === null || $importacion->estado !== EstadoImportacion::Validando) {
            return;
        }

        $ruta = is_string($importacion->archivo) && $importacion->archivo !== ''
            ? Storage::disk('local')->path($importacion->archivo)
            : '';

        if ($ruta === '' || ! is_file($ruta)) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));

            return;
        }

        $maxFilas = (int) config('usuarios.importacion.max_filas', 3000);

        try {
            $lectura = $this->leerArchivo($ruta, $importacion->tipo, $plantilla, $maxFilas);
        } catch (Throwable) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));

            return;
        }

        if ($lectura['error'] !== null) {
            $this->marcarFallida($importacion, $lectura['error']);

            return;
        }

        $filasCrudas = $lectura['filas'];
        if ($filasCrudas === []) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_vacio'));

            return;
        }

        $evaluadas = $this->evaluarFilas($importacion->tipo, $filasCrudas, $plantilla);

        // Limpia filas previas en caso de reintento
        $importacion->filas()->delete();

        $ahora = now();
        $lotes = array_chunk($evaluadas['filas'], 200);
        foreach ($lotes as $lote) {
            $registros = array_map(fn (array $f) => [
                'importacion_id' => $importacion->id,
                'numero' => $f['numero'],
                'datos' => json_encode($f['datos'], JSON_UNESCAPED_UNICODE),
                'estado' => $f['estado']->value,
                'errores' => $f['errores'] !== [] ? json_encode($f['errores'], JSON_UNESCAPED_UNICODE) : null,
                'resultado' => null,
                'created_at' => $ahora,
                'updated_at' => $ahora,
            ], $lote);

            ImportacionFila::insert($registros);
        }

        $resumen = $evaluadas['resumen'];
        $resumen['avisos'] = $lectura['desconocidas'];

        $importacion->forceFill([
            'estado' => EstadoImportacion::Validada,
            'resumen' => $resumen,
            'error' => null,
            'validada_at' => now(),
        ])->save();
    }

    public function failed(Throwable $e): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion !== null && $importacion->estado === EstadoImportacion::Validando) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));
        }
    }

    /**
     * Lee cabeceras y filas de datos con OpenSpout en streaming.
     *
     * @return array{
     *   filas: list<array{numero: int, datos: array<string, mixed>}>,
     *   desconocidas: list<string>,
     *   error: ?string
     * }
     */
    private function leerArchivo(
        string $ruta,
        TipoImportacion $tipo,
        PlantillaImportacion $plantilla,
        int $maxFilas,
    ): array {
        $ext = strtolower(pathinfo($ruta, PATHINFO_EXTENSION));
        $reader = $ext === 'csv'
            ? new CsvReader(new CsvReaderOptions(FIELD_DELIMITER: $this->detectarDelimitadorCsv($ruta)))
            : new XlsxReader;

        $reader->open($ruta);

        try {
            $hoja = $this->seleccionarHoja($reader);
            if ($hoja === null) {
                return ['filas' => [], 'desconocidas' => [], 'error' => __('usuarios.importacion.archivo_vacio')];
            }

            $mapa = null;
            $desconocidas = [];
            $filas = [];
            $numero = 0;

            foreach ($hoja->getRowIterator() as $row) {
                $numero++;
                $celdas = $row->toArray();

                if ($this->filaVacia($celdas)) {
                    continue;
                }

                if ($mapa === null) {
                    $cabecera = $plantilla->mapearCabeceras($tipo, $celdas);
                    if ($cabecera['faltantes'] !== []) {
                        return [
                            'filas' => [],
                            'desconocidas' => [],
                            'error' => __('usuarios.importacion.cabeceras_faltantes', [
                                'columnas' => implode(', ', $cabecera['faltantes']),
                            ]),
                        ];
                    }
                    $mapa = $cabecera['mapa'];
                    $desconocidas = $cabecera['desconocidas'];

                    continue;
                }

                $cruda = [];
                foreach ($mapa as $indice => $clave) {
                    $cruda[$clave] = $celdas[$indice] ?? null;
                }

                $normalizada = $plantilla->normalizarFila($tipo, $cruda);

                if ($plantilla->esFilaEjemplo($tipo, $normalizada)) {
                    continue;
                }

                $filas[] = ['numero' => $numero, 'datos' => $normalizada];

                if (count($filas) > $maxFilas) {
                    return [
                        'filas' => [],
                        'desconocidas' => [],
                        'error' => __('usuarios.importacion.limite_filas', ['max' => $maxFilas]),
                    ];
                }
            }

            if ($mapa === null) {
                return ['filas' => [], 'desconocidas' => [], 'error' => __('usuarios.importacion.archivo_vacio')];
            }

            return ['filas' => $filas, 'desconocidas' => $desconocidas, 'error' => null];
        } finally {
            $reader->close();
        }
    }

    /**
     * Valida cada fila (reglas de campo, BD y consistencia entre filas) y calcula
     * los contadores del `resumen`.
     *
     * @param  list<array{numero: int, datos: array<string, mixed>}>  $filas
     * @return array{
     *   filas: list<array{numero: int, datos: array<string, mixed>, estado: EstadoFilaImportacion, errores: array<string, list<string>>}>,
     *   resumen: array<string, int>
     * }
     */
    private function evaluarFilas(TipoImportacion $tipo, array $filas, PlantillaImportacion $plantilla): array
    {
        return $tipo === TipoImportacion::Personal
            ? $this->evaluarPersonal($filas, $plantilla)
            : $this->evaluarRepresentantesEstudiantes($filas, $plantilla);
    }

    /**
     * @param  list<array{numero: int, datos: array<string, mixed>}>  $filas
     * @return array{filas: list<array<string, mixed>>, resumen: array<string, int>}
     */
    private function evaluarPersonal(array $filas, PlantillaImportacion $plantilla): array
    {
        $cedulas = [];
        $correos = [];
        foreach ($filas as $f) {
            if (is_string($f['datos']['cedula']) && $f['datos']['cedula'] !== '') {
                $cedulas[$f['datos']['cedula']] = true;
            }
            if (is_string($f['datos']['correo']) && $f['datos']['correo'] !== '') {
                $correos[$f['datos']['correo']] = true;
            }
        }

        [$usuariosPorCedula, $usuariosPorCorreo] = $this->cargarUsuariosExistentes(
            array_keys($cedulas),
            array_keys($correos),
        );

        $correoEnArchivo = [];
        $cedulaEnArchivo = [];
        $resultado = [];
        $validas = 0;
        $conError = 0;
        $usuariosNuevos = [];
        $usuariosExistentes = [];

        foreach ($filas as $f) {
            $datos = $f['datos'];
            $errores = $plantilla->validarFila(TipoImportacion::Personal, $datos);

            $cedula = is_string($datos['cedula']) ? $datos['cedula'] : null;
            $correo = is_string($datos['correo']) ? $datos['correo'] : null;
            $existente = $cedula !== null ? ($usuariosPorCedula[$cedula] ?? null) : null;

            if ($existente !== null && $existente->trashed()) {
                $errores['cedula'][] = __('usuarios.importacion.cuenta_de_baja');
            }

            if ($correo !== null) {
                $duenoCorreo = $usuariosPorCorreo[$correo] ?? null;
                if ($duenoCorreo !== null && ($existente === null || $duenoCorreo->id !== $existente->id)) {
                    $errores['correo'][] = __('usuarios.importacion.correo_otra_persona');
                }
                if ($cedula !== null && isset($correoEnArchivo[$correo]) && $correoEnArchivo[$correo] !== $cedula) {
                    $errores['correo'][] = __('usuarios.importacion.correo_duplicado_archivo');
                }
            }

            if ($cedula !== null && isset($cedulaEnArchivo[$cedula])) {
                $prev = $cedulaEnArchivo[$cedula];
                if ($prev['nombre'] !== $datos['nombre'] || $prev['correo'] !== $datos['correo'] || $prev['rol'] !== $datos['rol']) {
                    $errores['cedula'][] = __('usuarios.importacion.usuario_duplicado_archivo');
                }
            }

            if ($errores === []) {
                $validas++;
                if ($cedula !== null) {
                    $cedulaEnArchivo[$cedula] ??= $datos;
                    if ($correo !== null) {
                        $correoEnArchivo[$correo] ??= $cedula;
                    }
                    if ($existente !== null) {
                        $usuariosExistentes[$cedula] = true;
                    } else {
                        $usuariosNuevos[$cedula] = true;
                    }
                }
                $estado = EstadoFilaImportacion::Valida;
            } else {
                $conError++;
                $estado = EstadoFilaImportacion::Error;
            }

            $resultado[] = [
                'numero' => $f['numero'],
                'datos' => $datos,
                'estado' => $estado,
                'errores' => $errores,
            ];
        }

        return [
            'filas' => $resultado,
            'resumen' => [
                'filas' => count($filas),
                'validas' => $validas,
                'con_error' => $conError,
                'usuarios_nuevos' => count($usuariosNuevos),
                'usuarios_existentes' => count($usuariosExistentes),
                'estudiantes_nuevos' => 0,
                'estudiantes_existentes' => 0,
                'vinculos_nuevos' => 0,
            ],
        ];
    }

    /**
     * @param  list<array{numero: int, datos: array<string, mixed>}>  $filas
     * @return array{filas: list<array<string, mixed>>, resumen: array<string, int>}
     */
    private function evaluarRepresentantesEstudiantes(array $filas, PlantillaImportacion $plantilla): array
    {
        $repCedulas = [];
        $repCorreos = [];
        $estCedulas = [];

        foreach ($filas as $f) {
            $d = $f['datos'];
            if (is_string($d['representante_cedula']) && $d['representante_cedula'] !== '') {
                $repCedulas[$d['representante_cedula']] = true;
            }
            if (is_string($d['representante_correo']) && $d['representante_correo'] !== '') {
                $repCorreos[$d['representante_correo']] = true;
            }
            if (is_string($d['estudiante_cedula']) && $d['estudiante_cedula'] !== '') {
                $estCedulas[$d['estudiante_cedula']] = true;
            }
        }

        [$usuariosPorCedula, $usuariosPorCorreo] = $this->cargarUsuariosExistentes(
            array_keys($repCedulas),
            array_keys($repCorreos),
        );

        /** @var array<string, Estudiante> $estudiantesPorCedula */
        $estudiantesPorCedula = [];
        if ($estCedulas !== []) {
            foreach (Estudiante::with('representantes:id,username')->whereIn('cedula', array_keys($estCedulas))->get() as $est) {
                $estudiantesPorCedula[$est->cedula] = $est;
            }
        }

        $correoEnArchivo = [];
        $estudianteEnArchivo = [];
        $principalPorEstudiante = [];
        $vinculosEnArchivo = [];

        $resultado = [];
        $validas = 0;
        $conError = 0;
        $usuariosNuevos = [];
        $usuariosExistentes = [];
        $estudiantesNuevos = [];
        $estudiantesExistentes = [];
        $vinculosNuevos = [];

        foreach ($filas as $f) {
            $datos = $f['datos'];
            $repCedula = is_string($datos['representante_cedula']) ? $datos['representante_cedula'] : null;
            $repCorreo = is_string($datos['representante_correo']) ? $datos['representante_correo'] : null;
            $estCedula = is_string($datos['estudiante_cedula']) ? $datos['estudiante_cedula'] : null;
            $repExistente = $repCedula !== null ? ($usuariosPorCedula[$repCedula] ?? null) : null;
            $estExistente = $estCedula !== null ? ($estudiantesPorCedula[$estCedula] ?? null) : null;

            $errores = $plantilla->validarFila(
                TipoImportacion::RepresentantesEstudiantes,
                $datos,
                representanteExiste: $repExistente !== null,
            );

            if ($repExistente !== null && $repExistente->trashed()) {
                $errores['representante_cedula'][] = __('usuarios.importacion.cuenta_de_baja');
            }

            if ($repCorreo !== null) {
                $duenoCorreo = $usuariosPorCorreo[$repCorreo] ?? null;
                if ($duenoCorreo !== null && ($repExistente === null || $duenoCorreo->id !== $repExistente->id)) {
                    $errores['representante_correo'][] = __('usuarios.importacion.correo_otra_persona');
                }
                if ($repCedula !== null && isset($correoEnArchivo[$repCorreo]) && $correoEnArchivo[$repCorreo] !== $repCedula) {
                    $errores['representante_correo'][] = __('usuarios.importacion.correo_duplicado_archivo');
                }
            }

            if ($estCedula !== null) {
                $huellaEstudiante = [
                    'nacionalidad' => $datos['estudiante_nacionalidad'],
                    'nombres' => $datos['estudiante_nombres'],
                    'apellidos' => $datos['estudiante_apellidos'],
                    'fecha_nacimiento' => $datos['estudiante_fecha_nacimiento'],
                    'sexo' => $datos['estudiante_sexo'],
                ];

                if (isset($estudianteEnArchivo[$estCedula]) && $estudianteEnArchivo[$estCedula] !== $huellaEstudiante) {
                    $errores['estudiante_cedula'][] = __('usuarios.importacion.estudiante_inconsistente');
                }

                if ($datos['principal'] === true && isset($principalPorEstudiante[$estCedula])) {
                    $errores['principal'][] = __('usuarios.importacion.multiples_principales');
                }

                if ($repCedula !== null) {
                    $claveVinculo = "{$estCedula}|{$repCedula}";
                    if (isset($vinculosEnArchivo[$claveVinculo])) {
                        $errores['representante_cedula'][] = __('usuarios.importacion.vinculo_duplicado_archivo');
                    }
                }
            }

            if ($errores === []) {
                $validas++;
                $estado = EstadoFilaImportacion::Valida;

                if ($repCedula !== null) {
                    if ($repCorreo !== null) {
                        $correoEnArchivo[$repCorreo] ??= $repCedula;
                    }
                    if ($repExistente !== null) {
                        $usuariosExistentes[$repCedula] = true;
                    } else {
                        $usuariosNuevos[$repCedula] = true;
                    }
                }

                if ($estCedula !== null) {
                    $estudianteEnArchivo[$estCedula] ??= [
                        'nacionalidad' => $datos['estudiante_nacionalidad'],
                        'nombres' => $datos['estudiante_nombres'],
                        'apellidos' => $datos['estudiante_apellidos'],
                        'fecha_nacimiento' => $datos['estudiante_fecha_nacimiento'],
                        'sexo' => $datos['estudiante_sexo'],
                    ];
                    if ($datos['principal'] === true) {
                        $principalPorEstudiante[$estCedula] = true;
                    }
                    if ($estExistente !== null) {
                        $estudiantesExistentes[$estCedula] = true;
                    } else {
                        $estudiantesNuevos[$estCedula] = true;
                    }

                    if ($repCedula !== null) {
                        $claveVinculo = "{$estCedula}|{$repCedula}";
                        $vinculosEnArchivo[$claveVinculo] = true;

                        $vinculoYaExiste = $estExistente !== null
                            && $estExistente->representantes->contains('username', $repCedula);
                        if (! $vinculoYaExiste) {
                            $vinculosNuevos[$claveVinculo] = true;
                        }
                    }
                }
            } else {
                $conError++;
                $estado = EstadoFilaImportacion::Error;
            }

            $resultado[] = [
                'numero' => $f['numero'],
                'datos' => $datos,
                'estado' => $estado,
                'errores' => $errores,
            ];
        }

        return [
            'filas' => $resultado,
            'resumen' => [
                'filas' => count($filas),
                'validas' => $validas,
                'con_error' => $conError,
                'usuarios_nuevos' => count($usuariosNuevos),
                'usuarios_existentes' => count($usuariosExistentes),
                'estudiantes_nuevos' => count($estudiantesNuevos),
                'estudiantes_existentes' => count($estudiantesExistentes),
                'vinculos_nuevos' => count($vinculosNuevos),
            ],
        ];
    }

    /**
     * Precarga usuarios existentes (incluidas bajas) por cédula y por correo en
     * una sola consulta para evitar N+1 durante la validación.
     *
     * @param  list<string>  $cedulas
     * @param  list<string>  $correos
     * @return array{0: array<string, User>, 1: array<string, User>}
     */
    private function cargarUsuariosExistentes(array $cedulas, array $correos): array
    {
        if ($cedulas === [] && $correos === []) {
            return [[], []];
        }

        $usuarios = User::withTrashed()
            ->where(function ($query) use ($cedulas, $correos) {
                if ($cedulas !== []) {
                    $query->whereIn('username', $cedulas);
                }
                if ($correos !== []) {
                    $query->orWhereIn('email', $correos);
                }
            })
            ->get(['id', 'username', 'email', 'deleted_at']);

        $porCedula = [];
        $porCorreo = [];
        foreach ($usuarios as $user) {
            $porCedula[$user->username] = $user;
            $porCorreo[mb_strtolower($user->email)] = $user;
        }

        return [$porCedula, $porCorreo];
    }

    /**
     * Elige la hoja `Datos` en archivos XLSX (si existe) o la primera hoja.
     */
    private function seleccionarHoja(CsvReader|XlsxReader $reader): mixed
    {
        $primera = null;
        foreach ($reader->getSheetIterator() as $hoja) {
            $primera ??= $hoja;
            if (strtolower($hoja->getName()) === 'datos') {
                return $hoja;
            }
        }

        return $primera;
    }

    /** Detecta `;` o `,` en la primera línea no vacía del CSV. */
    private function detectarDelimitadorCsv(string $ruta): string
    {
        $handle = fopen($ruta, 'rb');
        if ($handle === false) {
            return ';';
        }

        $linea = '';
        while (($leida = fgets($handle)) !== false) {
            if (trim($leida) !== '') {
                $linea = $leida;
                break;
            }
        }
        fclose($handle);

        return substr_count($linea, ';') >= substr_count($linea, ',') ? ';' : ',';
    }

    /** @param array<int, mixed> $celdas */
    private function filaVacia(array $celdas): bool
    {
        foreach ($celdas as $valor) {
            if ($valor !== null && trim((string) (is_scalar($valor) ? $valor : '1')) !== '') {
                return false;
            }
        }

        return true;
    }

    private function marcarFallida(Importacion $importacion, string $mensaje): void
    {
        $importacion->forceFill([
            'estado' => EstadoImportacion::Fallida,
            'error' => $mensaje,
        ])->save();
    }
}
