<?php

namespace App\Services\Usuarios\Importacion;

use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Academico\ResolutorSeccionImportacion;
use App\Services\Usuarios\PlantillaImportacion;

/**
 * Evaluación en memoria (sin escritura en BD) de las filas leídas de una
 * importación: combina validación de formato, precarga en bloque contra la BD
 * (sin N+1) y consistencia entre filas del mismo archivo.
 */
class EvaluadorImportacion
{
    public function __construct(private readonly PlantillaImportacion $plantilla) {}

    /**
     * @param  list<array{numero: int, datos: array<string, mixed>}>  $filas
     * @return array{
     *   filas: list<array{numero: int, datos: array<string, mixed>, estado: EstadoFilaImportacion, errores: array<string, list<string>>}>,
     *   resumen: array<string, int>
     * }
     */
    public function evaluar(TipoImportacion $tipo, array $filas): array
    {
        return $tipo === TipoImportacion::Personal
            ? $this->evaluarPersonal($filas)
            : $this->evaluarRepresentantesEstudiantes($filas);
    }

    /**
     * @param  list<array{numero: int, datos: array<string, mixed>}>  $filas
     * @return array{filas: list<array<string, mixed>>, resumen: array<string, int>}
     */
    private function evaluarPersonal(array $filas): array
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
            $errores = $this->plantilla->validarFila(TipoImportacion::Personal, $datos);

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
    private function evaluarRepresentantesEstudiantes(array $filas): array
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
        $seccionPorEstudiante = [];
        $principalPorEstudiante = [];
        $vinculosEnArchivo = [];
        $resolutorSeccion = new ResolutorSeccionImportacion;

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

            $errores = $this->plantilla->validarFila(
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

            $huellaEstudiante = [
                'nacionalidad' => $datos['estudiante_nacionalidad'],
                'nombres' => $datos['estudiante_nombres'],
                'apellidos' => $datos['estudiante_apellidos'],
                'fecha_nacimiento' => $datos['estudiante_fecha_nacimiento'],
                'sexo' => $datos['estudiante_sexo'],
            ];

            $seccionTexto = is_string($datos['seccion'] ?? null) ? $datos['seccion'] : null;
            $seccionResuelta = null;
            if ($seccionTexto !== null && $seccionTexto !== '') {
                $res = $resolutorSeccion->resolver($seccionTexto);
                if ($res['error'] !== null) {
                    $errores['seccion'][] = $res['error'];
                } else {
                    $seccionResuelta = $res['seccion'];
                }
            }

            if ($estCedula !== null) {
                if (isset($estudianteEnArchivo[$estCedula]) && $estudianteEnArchivo[$estCedula] !== $huellaEstudiante) {
                    $errores['estudiante_cedula'][] = __('usuarios.importacion.estudiante_inconsistente');
                }
                if ($seccionResuelta !== null && isset($seccionPorEstudiante[$estCedula]) && $seccionPorEstudiante[$estCedula] !== $seccionResuelta->id) {
                    $errores['seccion'][] = __('usuarios.importacion.seccion_inconsistente');
                }
                if ($datos['principal'] === true && isset($principalPorEstudiante[$estCedula])) {
                    $errores['principal'][] = __('usuarios.importacion.multiples_principales');
                }
                if ($repCedula !== null && isset($vinculosEnArchivo["{$estCedula}|{$repCedula}"])) {
                    $errores['representante_cedula'][] = __('usuarios.importacion.vinculo_duplicado_archivo');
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
                    $estudianteEnArchivo[$estCedula] ??= $huellaEstudiante;
                    if ($seccionResuelta !== null) {
                        $seccionPorEstudiante[$estCedula] ??= $seccionResuelta->id;
                    }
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
}
