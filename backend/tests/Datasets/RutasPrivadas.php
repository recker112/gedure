<?php

use App\Enums\Permission;
use App\Models\User;

/**
 * Todas las rutas privadas (`auth.full`): método, URI y closure que prepara los
 * datos para `$user` y devuelve el cuerpo de la petición. Lo recorren
 * TwoFactorAccessTest (401 sin token, 403 con el temporal) y EstadoCuentaTest
 * (403 de una suspendida, 401 de una baja). CoberturaRutasPrivadasTest exige que
 * no falte ni sobre ninguna: una ruta privada nueva sin entrada aquí falla.
 *
 * El closure recibe al usuario que hace la petición: le da el permiso de la ruta
 * y crea los registros que la URI necesita (ids fijos), para que el único motivo
 * de un 401/403 sea el token o el estado de la cuenta.
 *
 * @return array<string, array{0: string, 1: string, 2: Closure(User): array<string, mixed>}>
 */
function rutasPrivadas(): array
{
    $canalPropio = fn (User $user) => [
        'channel_name' => 'presence-App.Models.User.'.$user->id,
        'socket_id' => '1234.5678',
    ];

    // Sin datos de petición: solo da el permiso de la ruta (`{id}` = 1, la propia persona)
    $con = fn (Permission $permiso) => function (User $user) use ($permiso) {
        $user->givePermissionTo($permiso);

        return [];
    };

    return [
        // Usuarios (routes/api/usuarios/)
        'GET /usuarios' => ['GET', '/api/v1/usuarios', $con(Permission::UsuariosUsuarioShow)],
        'GET /usuarios/{id}' => ['GET', '/api/v1/usuarios/1', $con(Permission::UsuariosUsuarioShow)],
        'GET /usuarios/{id}/actividad' => ['GET', '/api/v1/usuarios/1/actividad', $con(Permission::UsuariosUsuarioShow)],
        'GET /usuarios/{id}/estudiantes' => ['GET', '/api/v1/usuarios/1/estudiantes', $con(Permission::UsuariosUsuarioShow)],
        'GET /roles' => ['GET', '/api/v1/roles', $con(Permission::UsuariosUsuarioShow)],
        'GET /permisos' => ['GET', '/api/v1/permisos', $con(Permission::UsuariosUsuarioShow)],
        'PUT /usuarios/{id}/roles' => ['PUT', '/api/v1/usuarios/1/roles', $con(Permission::UsuariosRolUpdate)],
        'PUT /usuarios/{id}/permisos' => ['PUT', '/api/v1/usuarios/1/permisos', $con(Permission::UsuariosPermisoUpdate)],
        'POST /usuarios/roles/bloque' => ['POST', '/api/v1/usuarios/roles/bloque', $con(Permission::UsuariosRolUpdate)],
        'POST /usuarios' => ['POST', '/api/v1/usuarios', $con(Permission::UsuariosUsuarioCreate)],
        'POST /usuarios/{id}/activacion' => ['POST', '/api/v1/usuarios/1/activacion', $con(Permission::UsuariosUsuarioCreate)],
        'PATCH /usuarios/{id}' => ['PATCH', '/api/v1/usuarios/1', $con(Permission::UsuariosUsuarioUpdate)],
        'POST /usuarios/{id}/suspender' => ['POST', '/api/v1/usuarios/1/suspender', $con(Permission::UsuariosUsuarioUpdate)],
        'POST /usuarios/{id}/reactivar' => ['POST', '/api/v1/usuarios/1/reactivar', $con(Permission::UsuariosUsuarioUpdate)],
        'DELETE /usuarios/{id}/sesiones' => ['DELETE', '/api/v1/usuarios/1/sesiones', $con(Permission::UsuariosUsuarioUpdate)],
        'DELETE /usuarios/{id}' => ['DELETE', '/api/v1/usuarios/1', $con(Permission::UsuariosUsuarioDestroy)],
        'POST /usuarios/{id}/restaurar' => ['POST', '/api/v1/usuarios/1/restaurar', $con(Permission::UsuariosUsuarioDestroy)],

        // Estudiantes y vínculos (routes/api/usuarios/estudiantes.api.php)
        'GET /estudiantes' => ['GET', '/api/v1/estudiantes', $con(Permission::UsuariosEstudianteShow)],
        'GET /estudiantes/{id}' => ['GET', '/api/v1/estudiantes/1', $con(Permission::UsuariosEstudianteShow)],
        'GET /estudiantes/exportar' => ['GET', '/api/v1/estudiantes/exportar', $con(Permission::UsuariosEstudianteExportar)],
        'POST /estudiantes' => ['POST', '/api/v1/estudiantes', $con(Permission::UsuariosEstudianteCreate)],
        'PATCH /estudiantes/{id}' => ['PATCH', '/api/v1/estudiantes/1', $con(Permission::UsuariosEstudianteUpdate)],
        'DELETE /estudiantes/{id}' => ['DELETE', '/api/v1/estudiantes/1', $con(Permission::UsuariosEstudianteDestroy)],
        'POST /estudiantes/{id}/representantes' => ['POST', '/api/v1/estudiantes/1/representantes', $con(Permission::UsuariosEstudianteUpdate)],
        'PATCH /estudiantes/{id}/representantes/{userId}' => ['PATCH', '/api/v1/estudiantes/1/representantes/1', $con(Permission::UsuariosEstudianteUpdate)],
        'DELETE /estudiantes/{id}/representantes/{userId}' => ['DELETE', '/api/v1/estudiantes/1/representantes/1', $con(Permission::UsuariosEstudianteUpdate)],

        // Mis estudiantes (routes/api/mis-estudiantes/mis-estudiantes.api.php)
        'GET /mis-estudiantes' => ['GET', '/api/v1/mis-estudiantes', $con(Permission::MisEstudiantesEstudianteShow)],
        'GET /mis-estudiantes/{id}' => ['GET', '/api/v1/mis-estudiantes/1', $con(Permission::MisEstudiantesEstudianteShow)],
        'GET /mis-estudiantes/{id}/notas' => ['GET', '/api/v1/mis-estudiantes/1/notas', $con(Permission::MisEstudiantesEstudianteShow)],
        'GET /mis-estudiantes/{id}/boletas' => ['GET', '/api/v1/mis-estudiantes/1/boletas', $con(Permission::MisEstudiantesEstudianteShow)],
        'GET /mis-estudiantes/{id}/boletas/{boletaId}/descargar' => ['GET', '/api/v1/mis-estudiantes/1/boletas/1/descargar', $con(Permission::MisEstudiantesEstudianteShow)],

        // Importaciones (routes/api/usuarios/importaciones.api.php)
        'GET /importaciones/plantilla' => ['GET', '/api/v1/importaciones/plantilla?tipo=personal', $con(Permission::UsuariosUsuarioImportar)],
        'GET /importaciones' => ['GET', '/api/v1/importaciones', $con(Permission::UsuariosUsuarioImportar)],
        'POST /importaciones' => ['POST', '/api/v1/importaciones', $con(Permission::UsuariosUsuarioImportar)],
        'GET /importaciones/{id}' => ['GET', '/api/v1/importaciones/1', $con(Permission::UsuariosUsuarioImportar)],
        'GET /importaciones/{id}/filas' => ['GET', '/api/v1/importaciones/1/filas', $con(Permission::UsuariosUsuarioImportar)],
        'POST /importaciones/{id}/confirmar' => ['POST', '/api/v1/importaciones/1/confirmar', $con(Permission::UsuariosUsuarioImportar)],
        'DELETE /importaciones/{id}' => ['DELETE', '/api/v1/importaciones/1', $con(Permission::UsuariosUsuarioImportar)],
        'GET /importaciones/{id}/errores' => ['GET', '/api/v1/importaciones/1/errores', $con(Permission::UsuariosUsuarioImportar)],

        // Académico — Periodos escolares y lapsos (routes/api/academico/)
        'GET /academico/periodos' => ['GET', '/api/v1/academico/periodos', $con(Permission::AcademicoPeriodoShow)],
        'GET /academico/periodos/{id}' => ['GET', '/api/v1/academico/periodos/1', $con(Permission::AcademicoPeriodoShow)],
        'POST /academico/periodos' => ['POST', '/api/v1/academico/periodos', $con(Permission::AcademicoPeriodoCreate)],
        'PATCH /academico/periodos/{id}' => ['PATCH', '/api/v1/academico/periodos/1', $con(Permission::AcademicoPeriodoUpdate)],
        'DELETE /academico/periodos/{id}' => ['DELETE', '/api/v1/academico/periodos/1', $con(Permission::AcademicoPeriodoDestroy)],
        'POST /academico/periodos/{id}/activar' => ['POST', '/api/v1/academico/periodos/1/activar', $con(Permission::AcademicoPeriodoUpdate)],
        'POST /academico/periodos/{id}/cerrar' => ['POST', '/api/v1/academico/periodos/1/cerrar', $con(Permission::AcademicoPeriodoUpdate)],
        'GET /academico/periodos/{id}/transicion' => ['GET', '/api/v1/academico/periodos/1/transicion', $con(Permission::AcademicoPeriodoUpdate)],
        'POST /academico/periodos/{id}/transicion' => ['POST', '/api/v1/academico/periodos/1/transicion', $con(Permission::AcademicoPeriodoUpdate)],
        'POST /academico/periodos/{id}/copiar-secciones' => ['POST', '/api/v1/academico/periodos/1/copiar-secciones', $con(Permission::AcademicoSeccionCreate)],
        'PATCH /academico/lapsos/{id}' => ['PATCH', '/api/v1/academico/lapsos/1', $con(Permission::AcademicoPeriodoUpdate)],
        'POST /academico/lapsos/{id}/activar' => ['POST', '/api/v1/academico/lapsos/1/activar', $con(Permission::AcademicoLapsoAbrir)],
        'POST /academico/lapsos/{id}/abrir-carga' => ['POST', '/api/v1/academico/lapsos/1/abrir-carga', $con(Permission::AcademicoLapsoAbrir)],
        'POST /academico/lapsos/{id}/cerrar-carga' => ['POST', '/api/v1/academico/lapsos/1/cerrar-carga', $con(Permission::AcademicoLapsoCerrar)],
        'POST /academico/lapsos/{id}/cerrar' => ['POST', '/api/v1/academico/lapsos/1/cerrar', $con(Permission::AcademicoLapsoCerrar)],

        // Académico — Planes de estudio, grados, pensum y materias
        'GET /academico/planes-estudio' => ['GET', '/api/v1/academico/planes-estudio', $con(Permission::AcademicoPlanShow)],
        'GET /academico/planes-estudio/{id}' => ['GET', '/api/v1/academico/planes-estudio/1', $con(Permission::AcademicoPlanShow)],
        'POST /academico/planes-estudio' => ['POST', '/api/v1/academico/planes-estudio', $con(Permission::AcademicoPlanCreate)],
        'PATCH /academico/planes-estudio/{id}' => ['PATCH', '/api/v1/academico/planes-estudio/1', $con(Permission::AcademicoPlanUpdate)],
        'DELETE /academico/planes-estudio/{id}' => ['DELETE', '/api/v1/academico/planes-estudio/1', $con(Permission::AcademicoPlanDestroy)],
        'POST /academico/planes-estudio/{id}/grados' => ['POST', '/api/v1/academico/planes-estudio/1/grados', $con(Permission::AcademicoPlanCreate)],
        'POST /academico/planes-estudio/{id}/grados/plantilla' => ['POST', '/api/v1/academico/planes-estudio/1/grados/plantilla', $con(Permission::AcademicoPlanCreate)],
        'PATCH /academico/grados/{id}' => ['PATCH', '/api/v1/academico/grados/1', $con(Permission::AcademicoPlanUpdate)],
        'DELETE /academico/grados/{id}' => ['DELETE', '/api/v1/academico/grados/1', $con(Permission::AcademicoPlanDestroy)],
        'PUT /academico/grados/{id}/pensum' => ['PUT', '/api/v1/academico/grados/1/pensum', $con(Permission::AcademicoPlanUpdate)],
        'GET /academico/materias' => ['GET', '/api/v1/academico/materias', $con(Permission::AcademicoPlanShow)],
        'POST /academico/materias' => ['POST', '/api/v1/academico/materias', $con(Permission::AcademicoPlanCreate)],
        'PATCH /academico/materias/{id}' => ['PATCH', '/api/v1/academico/materias/1', $con(Permission::AcademicoPlanUpdate)],
        'DELETE /academico/materias/{id}' => ['DELETE', '/api/v1/academico/materias/1', $con(Permission::AcademicoPlanDestroy)],

        // Académico — Secciones y asignaciones
        'GET /academico/secciones' => ['GET', '/api/v1/academico/secciones', $con(Permission::AcademicoSeccionShow)],
        'GET /academico/secciones/{id}' => ['GET', '/api/v1/academico/secciones/1', $con(Permission::AcademicoSeccionShow)],
        'POST /academico/secciones' => ['POST', '/api/v1/academico/secciones', $con(Permission::AcademicoSeccionCreate)],
        'PATCH /academico/secciones/{id}' => ['PATCH', '/api/v1/academico/secciones/1', $con(Permission::AcademicoSeccionUpdate)],
        'DELETE /academico/secciones/{id}' => ['DELETE', '/api/v1/academico/secciones/1', $con(Permission::AcademicoSeccionDestroy)],
        'PUT /academico/secciones/{id}/asignaciones' => ['PUT', '/api/v1/academico/secciones/1/asignaciones', $con(Permission::AcademicoSeccionUpdate)],

        // Académico — Inscripciones y materias pendientes
        'GET /academico/secciones/{id}/inscripciones' => ['GET', '/api/v1/academico/secciones/1/inscripciones', $con(Permission::AcademicoSeccionShow)],
        'POST /academico/secciones/{id}/inscripciones' => ['POST', '/api/v1/academico/secciones/1/inscripciones', $con(Permission::AcademicoInscripcionCreate)],
        'POST /academico/secciones/{id}/inscripciones/ordenar-lista' => ['POST', '/api/v1/academico/secciones/1/inscripciones/ordenar-lista', $con(Permission::AcademicoInscripcionUpdate)],
        'PATCH /academico/inscripciones/{id}' => ['PATCH', '/api/v1/academico/inscripciones/1', $con(Permission::AcademicoInscripcionUpdate)],
        'DELETE /academico/inscripciones/{id}' => ['DELETE', '/api/v1/academico/inscripciones/1', $con(Permission::AcademicoInscripcionDestroy)],
        'POST /academico/inscripciones/{id}/materias-pendientes' => ['POST', '/api/v1/academico/inscripciones/1/materias-pendientes', $con(Permission::AcademicoInscripcionCreate)],
        'PATCH /academico/materias-pendientes/{id}' => ['PATCH', '/api/v1/academico/materias-pendientes/1', $con(Permission::AcademicoInscripcionUpdate)],
        'DELETE /academico/materias-pendientes/{id}' => ['DELETE', '/api/v1/academico/materias-pendientes/1', $con(Permission::AcademicoInscripcionDestroy)],

        // Notas — Carga de lapso, correcciones e historial (routes/api/notas/)
        'GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}' => ['GET', '/api/v1/notas/secciones/1/materias/1/lapsos/1', $con(Permission::NotasNotaShow)],
        'PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}' => ['PUT', '/api/v1/notas/secciones/1/materias/1/lapsos/1', $con(Permission::NotasNotaUpdate)],
        'PATCH /notas/lapso/{id}/corregir' => ['PATCH', '/api/v1/notas/lapso/1/corregir', $con(Permission::NotasNotaCorregir)],
        'POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir' => ['POST', '/api/v1/notas/secciones/1/materias/1/lapsos/1/corregir', $con(Permission::NotasNotaCorregir)],
        'GET /notas/secciones/{seccionId}/historial' => ['GET', '/api/v1/notas/secciones/1/historial', $con(Permission::NotasNotaShow)],
        'GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}' => ['GET', '/api/v1/notas/cuaderno/secciones/1/materias/1/lapsos/1', $con(Permission::NotasNotaShow)],
        'POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones' => ['POST', '/api/v1/notas/cuaderno/secciones/1/materias/1/lapsos/1/evaluaciones', $con(Permission::NotasNotaUpdate)],
        'PATCH /notas/cuaderno/evaluaciones/{id}' => ['PATCH', '/api/v1/notas/cuaderno/evaluaciones/1', $con(Permission::NotasNotaUpdate)],
        'DELETE /notas/cuaderno/evaluaciones/{id}' => ['DELETE', '/api/v1/notas/cuaderno/evaluaciones/1', $con(Permission::NotasNotaUpdate)],
        'PUT /notas/cuaderno/evaluaciones/{id}/calificaciones' => ['PUT', '/api/v1/notas/cuaderno/evaluaciones/1/calificaciones', $con(Permission::NotasNotaUpdate)],
        'POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar' => ['POST', '/api/v1/notas/cuaderno/secciones/1/materias/1/lapsos/1/volcar', $con(Permission::NotasNotaUpdate)],
        'GET /notas/secciones/{seccionId}/revisiones' => ['GET', '/api/v1/notas/secciones/1/revisiones', $con(Permission::NotasNotaShow)],
        'PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision' => ['PUT', '/api/v1/notas/inscripciones/1/materias/1/revision', $con(Permission::NotasRevisionUpdate)],
        'POST /notas/materias-pendientes/{id}/evaluaciones' => ['POST', '/api/v1/notas/materias-pendientes/1/evaluaciones', $con(Permission::NotasRevisionUpdate)],
        'GET /notas/secciones/{seccionId}/final-primaria' => ['GET', '/api/v1/notas/secciones/1/final-primaria', $con(Permission::NotasNotaShow)],
        'PUT /notas/secciones/{seccionId}/final-primaria' => ['PUT', '/api/v1/notas/secciones/1/final-primaria', $con(Permission::NotasNotaUpdate)],
        'GET /notas/panel' => ['GET', '/api/v1/notas/panel', $con(Permission::NotasNotaShow)],
        'GET /notas/secciones/{seccionId}/sabana' => ['GET', '/api/v1/notas/secciones/1/sabana', $con(Permission::NotasNotaShow)],
        'GET /notas/secciones/{seccionId}/sabana/exportar' => ['GET', '/api/v1/notas/secciones/1/sabana/exportar', $con(Permission::NotasSabanaExportar)],

        // Documentos — Configuración del plantel (routes/api/documentos/)
        'GET /documentos/plantel' => ['GET', '/api/v1/documentos/plantel', $con(Permission::DocumentosPlantelUpdate)],
        'PUT /documentos/plantel' => ['PUT', '/api/v1/documentos/plantel', $con(Permission::DocumentosPlantelUpdate)],
        'GET /documentos/plantel/escudo' => ['GET', '/api/v1/documentos/plantel/escudo', $con(Permission::DocumentosPlantelUpdate)],
        'POST /documentos/plantel/escudo' => ['POST', '/api/v1/documentos/plantel/escudo', $con(Permission::DocumentosPlantelUpdate)],
        'DELETE /documentos/plantel/escudo' => ['DELETE', '/api/v1/documentos/plantel/escudo', $con(Permission::DocumentosPlantelUpdate)],

        // Documentos — Boletas PDF (routes/api/documentos/boletas.api.php)
        'GET /documentos/boletas/secciones/{seccionId}' => ['GET', '/api/v1/documentos/boletas/secciones/1', $con(Permission::DocumentosBoletaShow)],
        'POST /documentos/boletas/secciones/{seccionId}/lotes' => ['POST', '/api/v1/documentos/boletas/secciones/1/lotes', $con(Permission::DocumentosBoletaGenerar)],
        'POST /documentos/boletas/periodos/{periodoId}/lotes' => ['POST', '/api/v1/documentos/boletas/periodos/1/lotes', $con(Permission::DocumentosBoletaGenerar)],
        'GET /documentos/boletas/lotes/{loteId}' => ['GET', '/api/v1/documentos/boletas/lotes/1', $con(Permission::DocumentosBoletaShow)],
        'POST /documentos/boletas/inscripciones/{inscripcionId}' => ['POST', '/api/v1/documentos/boletas/inscripciones/1', $con(Permission::DocumentosBoletaGenerar)],
        'POST /documentos/boletas/secciones/{seccionId}/publicar' => ['POST', '/api/v1/documentos/boletas/secciones/1/publicar', $con(Permission::DocumentosBoletaPublicar)],
        'POST /documentos/boletas/secciones/{seccionId}/despublicar' => ['POST', '/api/v1/documentos/boletas/secciones/1/despublicar', $con(Permission::DocumentosBoletaPublicar)],
        'POST /documentos/boletas/periodos/{periodoId}/publicar' => ['POST', '/api/v1/documentos/boletas/periodos/1/publicar', $con(Permission::DocumentosBoletaPublicar)],
        'POST /documentos/boletas/periodos/{periodoId}/despublicar' => ['POST', '/api/v1/documentos/boletas/periodos/1/despublicar', $con(Permission::DocumentosBoletaPublicar)],
        'POST /documentos/boletas/{boletaId}/publicar' => ['POST', '/api/v1/documentos/boletas/1/publicar', $con(Permission::DocumentosBoletaPublicar)],
        'POST /documentos/boletas/{boletaId}/despublicar' => ['POST', '/api/v1/documentos/boletas/1/despublicar', $con(Permission::DocumentosBoletaPublicar)],
        'GET /documentos/boletas/{boletaId}/descargar' => ['GET', '/api/v1/documentos/boletas/1/descargar', $con(Permission::DocumentosBoletaShow)],
        'GET /documentos/boletas/secciones/{seccionId}/zip' => ['GET', '/api/v1/documentos/boletas/secciones/1/zip', $con(Permission::DocumentosBoletaShow)],

        // Documentos — Plantillas Word y Documentos Oficiales (routes/api/documentos/)
        'GET /documentos/plantillas' => ['GET', '/api/v1/documentos/plantillas', $con(Permission::DocumentosPlantillaUpdate)],
        'POST /documentos/plantillas/{plantillaId}/archivo' => ['POST', '/api/v1/documentos/plantillas/1/archivo', $con(Permission::DocumentosPlantillaUpdate)],
        'DELETE /documentos/plantillas/{plantillaId}/archivo' => ['DELETE', '/api/v1/documentos/plantillas/1/archivo', $con(Permission::DocumentosPlantillaUpdate)],
        'GET /documentos/plantillas/{plantillaId}/descargar' => ['GET', '/api/v1/documentos/plantillas/1/descargar', $con(Permission::DocumentosPlantillaUpdate)],
        'GET /documentos/oficiales' => ['GET', '/api/v1/documentos/oficiales', $con(Permission::DocumentosOficialShow)],
        'GET /documentos/oficiales/{documentoId}' => ['GET', '/api/v1/documentos/oficiales/1', $con(Permission::DocumentosOficialShow)],
        'GET /documentos/oficiales/{documentoId}/descargar' => ['GET', '/api/v1/documentos/oficiales/1/descargar', $con(Permission::DocumentosOficialShow)],
        'POST /documentos/oficiales/resumen-final' => ['POST', '/api/v1/documentos/oficiales/resumen-final', $con(Permission::DocumentosOficialGenerar)],
        'POST /documentos/oficiales/notas-certificadas' => ['POST', '/api/v1/documentos/oficiales/notas-certificadas', $con(Permission::DocumentosOficialGenerar)],
        'POST /documentos/oficiales/constancia-estudios' => ['POST', '/api/v1/documentos/oficiales/constancia-estudios', $con(Permission::DocumentosOficialGenerar)],

        // Finanzas — Configuración, tasa BCV y conceptos (routes/api/finanzas/)
        'GET /finanzas/configuracion' => ['GET', '/api/v1/finanzas/configuracion', $con(Permission::FinanzasConfiguracionUpdate)],
        'PUT /finanzas/configuracion' => ['PUT', '/api/v1/finanzas/configuracion', $con(Permission::FinanzasConfiguracionUpdate)],
        'GET /finanzas/tasas' => ['GET', '/api/v1/finanzas/tasas', $con(Permission::FinanzasTasaUpdate)],
        'POST /finanzas/tasas' => ['POST', '/api/v1/finanzas/tasas', $con(Permission::FinanzasTasaUpdate)],
        'POST /finanzas/tasas/sincronizar' => ['POST', '/api/v1/finanzas/tasas/sincronizar', $con(Permission::FinanzasTasaUpdate)],
        'GET /finanzas/conceptos' => ['GET', '/api/v1/finanzas/conceptos', $con(Permission::FinanzasConceptoUpdate)],
        'POST /finanzas/conceptos' => ['POST', '/api/v1/finanzas/conceptos', $con(Permission::FinanzasConceptoUpdate)],
        'PUT /finanzas/conceptos/{id}' => ['PUT', '/api/v1/finanzas/conceptos/1', $con(Permission::FinanzasConceptoUpdate)],
        'GET /finanzas/cuentas-bancarias' => ['GET', '/api/v1/finanzas/cuentas-bancarias', $con(Permission::FinanzasPagoShow)],
        'POST /finanzas/cuentas-bancarias' => ['POST', '/api/v1/finanzas/cuentas-bancarias', $con(Permission::FinanzasConfiguracionUpdate)],
        'PUT /finanzas/cuentas-bancarias/{id}' => ['PUT', '/api/v1/finanzas/cuentas-bancarias/1', $con(Permission::FinanzasConfiguracionUpdate)],
        'GET /finanzas/conciliaciones/plantilla' => ['GET', '/api/v1/finanzas/conciliaciones/plantilla?formato=csv', $con(Permission::FinanzasConciliacionCreate)],
        'POST /finanzas/conciliaciones/previsualizar' => ['POST', '/api/v1/finanzas/conciliaciones/previsualizar', $con(Permission::FinanzasConciliacionCreate)],
        'POST /finanzas/conciliaciones' => ['POST', '/api/v1/finanzas/conciliaciones', $con(Permission::FinanzasConciliacionCreate)],
        'GET /finanzas/conciliaciones' => ['GET', '/api/v1/finanzas/conciliaciones', $con(Permission::FinanzasPagoShow)],
        'GET /finanzas/conciliaciones/{id}' => ['GET', '/api/v1/finanzas/conciliaciones/1', $con(Permission::FinanzasPagoShow)],
        'POST /finanzas/conciliaciones/reconciliar' => ['POST', '/api/v1/finanzas/conciliaciones/reconciliar', $con(Permission::FinanzasPagoVerificar)],
        'GET /finanzas/pagos' => ['GET', '/api/v1/finanzas/pagos', $con(Permission::FinanzasPagoShow)],
        'GET /finanzas/pagos/{id}' => ['GET', '/api/v1/finanzas/pagos/1', $con(Permission::FinanzasPagoShow)],
        'GET /finanzas/pagos/{id}/comprobante' => ['GET', '/api/v1/finanzas/pagos/1/comprobante', $con(Permission::FinanzasPagoShow)],
        'POST /finanzas/pagos/{id}/aprobar' => ['POST', '/api/v1/finanzas/pagos/1/aprobar', $con(Permission::FinanzasPagoVerificar)],
        'POST /finanzas/pagos/{id}/rechazar' => ['POST', '/api/v1/finanzas/pagos/1/rechazar', $con(Permission::FinanzasPagoVerificar)],
        'GET /finanzas/movimientos-bancarios' => ['GET', '/api/v1/finanzas/movimientos-bancarios', $con(Permission::FinanzasPagoShow)],
        'POST /finanzas/movimientos-bancarios/{id}/ignorar' => ['POST', '/api/v1/finanzas/movimientos-bancarios/1/ignorar', $con(Permission::FinanzasPagoVerificar)],
        'POST /finanzas/movimientos-bancarios/{id}/restaurar' => ['POST', '/api/v1/finanzas/movimientos-bancarios/1/restaurar', $con(Permission::FinanzasPagoVerificar)],
        'GET /finanzas/monederos' => ['GET', '/api/v1/finanzas/monederos', $con(Permission::FinanzasMonederoShow)],
        'GET /finanzas/monederos/{userId}' => ['GET', '/api/v1/finanzas/monederos/1', $con(Permission::FinanzasMonederoShow)],
        'POST /finanzas/monederos/{userId}/ajuste' => ['POST', '/api/v1/finanzas/monederos/1/ajuste', $con(Permission::FinanzasMonederoUpdate)],
        'POST /finanzas/monederos/transferir' => ['POST', '/api/v1/finanzas/monederos/transferir', $con(Permission::FinanzasMonederoTransferir)],
        'GET /finanzas/resumen' => ['GET', '/api/v1/finanzas/resumen', $con(Permission::FinanzasDeudaShow)],
        'GET /finanzas/deudas' => ['GET', '/api/v1/finanzas/deudas', $con(Permission::FinanzasDeudaShow)],
        'GET /finanzas/deudas/por-estudiante' => ['GET', '/api/v1/finanzas/deudas/por-estudiante', $con(Permission::FinanzasDeudaShow)],
        'GET /finanzas/deudas/{id}' => ['GET', '/api/v1/finanzas/deudas/1', $con(Permission::FinanzasDeudaShow)],
        'POST /finanzas/deudas' => ['POST', '/api/v1/finanzas/deudas', $con(Permission::FinanzasDeudaCreate)],
        'GET /finanzas/representantes' => ['GET', '/api/v1/finanzas/representantes?q=Ana', $con(Permission::FinanzasDeudaCreate)],
        'POST /finanzas/deudas/{id}/abonos' => ['POST', '/api/v1/finanzas/deudas/1/abonos', $con(Permission::FinanzasDeudaUpdate)],
        'POST /finanzas/deudas/{id}/exonerar' => ['POST', '/api/v1/finanzas/deudas/1/exonerar', $con(Permission::FinanzasDeudaUpdate)],
        'POST /finanzas/deudas/{id}/anular' => ['POST', '/api/v1/finanzas/deudas/1/anular', $con(Permission::FinanzasDeudaUpdate)],
        'GET /finanzas/lotes' => ['GET', '/api/v1/finanzas/lotes', $con(Permission::FinanzasDeudaShow)],
        'GET /finanzas/lotes/{id}' => ['GET', '/api/v1/finanzas/lotes/1', $con(Permission::FinanzasDeudaShow)],
        'POST /finanzas/lotes/previsualizar' => ['POST', '/api/v1/finanzas/lotes/previsualizar', $con(Permission::FinanzasDeudaCreate)],
        'POST /finanzas/lotes' => ['POST', '/api/v1/finanzas/lotes', $con(Permission::FinanzasDeudaCreate)],
        'GET /finanzas/morosidad' => ['GET', '/api/v1/finanzas/morosidad', $con(Permission::FinanzasDeudaShow)],
        'POST /finanzas/exenciones' => ['POST', '/api/v1/finanzas/exenciones', $con(Permission::FinanzasDeudaUpdate)],
        'DELETE /finanzas/exenciones/{id}' => ['DELETE', '/api/v1/finanzas/exenciones/1', $con(Permission::FinanzasDeudaUpdate)],

        // Mis finanzas (routes/api/mis-finanzas/mis-finanzas.api.php)
        'GET /mis-finanzas/resumen' => ['GET', '/api/v1/mis-finanzas/resumen', $con(Permission::MisFinanzasCuentaShow)],
        'GET /mis-finanzas/deudas' => ['GET', '/api/v1/mis-finanzas/deudas', $con(Permission::MisFinanzasCuentaShow)],
        'POST /mis-finanzas/deudas/{id}/pagar' => ['POST', '/api/v1/mis-finanzas/deudas/1/pagar', $con(Permission::MisFinanzasCuentaShow)],
        'GET /mis-finanzas/movimientos' => ['GET', '/api/v1/mis-finanzas/movimientos', $con(Permission::MisFinanzasCuentaShow)],
        'GET /mis-finanzas/transferencias/destinatario' => ['GET', '/api/v1/mis-finanzas/transferencias/destinatario', $con(Permission::MisFinanzasMonederoTransferir)],
        'POST /mis-finanzas/transferencias' => ['POST', '/api/v1/mis-finanzas/transferencias', $con(Permission::MisFinanzasMonederoTransferir)],
        'GET /mis-finanzas/cuentas-bancarias' => ['GET', '/api/v1/mis-finanzas/cuentas-bancarias', $con(Permission::MisFinanzasCuentaShow)],
        'GET /mis-finanzas/pagos' => ['GET', '/api/v1/mis-finanzas/pagos', $con(Permission::MisFinanzasCuentaShow)],
        'GET /mis-finanzas/pagos/{id}/comprobante' => ['GET', '/api/v1/mis-finanzas/pagos/1/comprobante', $con(Permission::MisFinanzasCuentaShow)],
        'POST /mis-finanzas/pagos' => ['POST', '/api/v1/mis-finanzas/pagos', $con(Permission::MisFinanzasPagoCreate)],
        'POST /mis-finanzas/pagos/{id}/cancelar' => ['POST', '/api/v1/mis-finanzas/pagos/1/cancelar', $con(Permission::MisFinanzasPagoCreate)],

        // Notificaciones (routes/api/notificaciones.api.php)
        'GET /notificaciones' => ['GET', '/api/v1/notificaciones', fn () => []],
        'GET /notificaciones/no-leidas' => ['GET', '/api/v1/notificaciones/no-leidas', fn () => []],
        'POST /notificaciones/leer-todas' => ['POST', '/api/v1/notificaciones/leer-todas', fn () => []],
        'POST /notificaciones/{notificacion}/leer' => ['POST', '/api/v1/notificaciones/00000000-0000-0000-0000-000000000001/leer', fn () => []],

        // Web Push (routes/api/webpush.api.php)
        'POST /webpush/subscribe' => ['POST', '/api/v1/webpush/subscribe', fn () => []],
        'POST /webpush/unsubscribe' => ['POST', '/api/v1/webpush/unsubscribe', fn () => []],

        // Comunicación - cartelera interna (routes/api/comunicacion/)
        'GET /comunicacion/cartelera/noticias' => ['GET', '/api/v1/comunicacion/cartelera/noticias', fn () => []],
        'GET /comunicacion/cartelera/noticias/{slug}' => ['GET', '/api/v1/comunicacion/cartelera/noticias/noticia-demo', fn () => []],
        'GET /comunicacion/cartelera/noticias/{slug}/portada' => ['GET', '/api/v1/comunicacion/cartelera/noticias/noticia-demo/portada', fn () => []],
        'GET /comunicacion/cartelera/noticias/{slug}/imagenes/{imagen}' => ['GET', '/api/v1/comunicacion/cartelera/noticias/noticia-demo/imagenes/1', fn () => []],
        'GET /comunicacion/cartelera/comunicados' => ['GET', '/api/v1/comunicacion/cartelera/comunicados', fn () => []],
        'GET /comunicacion/cartelera/comunicados/{comunicado}' => ['GET', '/api/v1/comunicacion/cartelera/comunicados/1', fn () => []],

        // Comunicación - administración de noticias (routes/api/comunicacion/noticias.api.php)
        'GET /comunicacion/noticias' => ['GET', '/api/v1/comunicacion/noticias', $con(Permission::ComunicacionNoticiaShow)],
        'POST /comunicacion/noticias' => ['POST', '/api/v1/comunicacion/noticias', $con(Permission::ComunicacionNoticiaCreate)],
        'GET /comunicacion/noticias/{noticia}' => ['GET', '/api/v1/comunicacion/noticias/1', $con(Permission::ComunicacionNoticiaShow)],
        'PUT /comunicacion/noticias/{noticia}' => ['PUT', '/api/v1/comunicacion/noticias/1', $con(Permission::ComunicacionNoticiaUpdate)],
        'DELETE /comunicacion/noticias/{noticia}' => ['DELETE', '/api/v1/comunicacion/noticias/1', $con(Permission::ComunicacionNoticiaDestroy)],
        'POST /comunicacion/noticias/{noticia}/publicar' => ['POST', '/api/v1/comunicacion/noticias/1/publicar', $con(Permission::ComunicacionNoticiaUpdate)],
        'POST /comunicacion/noticias/{noticia}/archivar' => ['POST', '/api/v1/comunicacion/noticias/1/archivar', $con(Permission::ComunicacionNoticiaUpdate)],
        'GET /comunicacion/noticias/{noticia}/portada' => ['GET', '/api/v1/comunicacion/noticias/1/portada', $con(Permission::ComunicacionNoticiaShow)],
        'POST /comunicacion/noticias/{noticia}/portada' => ['POST', '/api/v1/comunicacion/noticias/1/portada', $con(Permission::ComunicacionNoticiaUpdate)],
        'DELETE /comunicacion/noticias/{noticia}/portada' => ['DELETE', '/api/v1/comunicacion/noticias/1/portada', $con(Permission::ComunicacionNoticiaUpdate)],
        'PATCH /comunicacion/noticias/{noticia}/imagenes/orden' => ['PATCH', '/api/v1/comunicacion/noticias/1/imagenes/orden', $con(Permission::ComunicacionNoticiaUpdate)],
        'POST /comunicacion/noticias/{noticia}/imagenes' => ['POST', '/api/v1/comunicacion/noticias/1/imagenes', $con(Permission::ComunicacionNoticiaUpdate)],
        'GET /comunicacion/noticias/{noticia}/imagenes/{imagen}' => ['GET', '/api/v1/comunicacion/noticias/1/imagenes/1', $con(Permission::ComunicacionNoticiaShow)],
        'DELETE /comunicacion/noticias/{noticia}/imagenes/{imagen}' => ['DELETE', '/api/v1/comunicacion/noticias/1/imagenes/1', $con(Permission::ComunicacionNoticiaUpdate)],

        // Comunicación - administración de comunicados (routes/api/comunicacion/comunicados.api.php)
        'POST /comunicacion/comunicados/preview-audiencia' => ['POST', '/api/v1/comunicacion/comunicados/preview-audiencia', $con(Permission::ComunicacionComunicadoCreate)],
        'GET /comunicacion/comunicados' => ['GET', '/api/v1/comunicacion/comunicados', $con(Permission::ComunicacionComunicadoShow)],
        'POST /comunicacion/comunicados' => ['POST', '/api/v1/comunicacion/comunicados', $con(Permission::ComunicacionComunicadoCreate)],
        'GET /comunicacion/comunicados/{comunicado}' => ['GET', '/api/v1/comunicacion/comunicados/1', $con(Permission::ComunicacionComunicadoShow)],
        'PUT /comunicacion/comunicados/{comunicado}' => ['PUT', '/api/v1/comunicacion/comunicados/1', $con(Permission::ComunicacionComunicadoUpdate)],
        'DELETE /comunicacion/comunicados/{comunicado}' => ['DELETE', '/api/v1/comunicacion/comunicados/1', $con(Permission::ComunicacionComunicadoDestroy)],
        'POST /comunicacion/comunicados/{comunicado}/publicar' => ['POST', '/api/v1/comunicacion/comunicados/1/publicar', $con(Permission::ComunicacionComunicadoUpdate)],
        'POST /comunicacion/comunicados/{comunicado}/archivar' => ['POST', '/api/v1/comunicacion/comunicados/1/archivar', $con(Permission::ComunicacionComunicadoUpdate)],
        'GET /comunicacion/comunicados/{comunicado}/lecturas' => ['GET', '/api/v1/comunicacion/comunicados/1/lecturas', $con(Permission::ComunicacionComunicadoShow)],

        // Comunicación - bandeja de soporte (routes/api/comunicacion/soporte.api.php)
        'GET /comunicacion/soporte' => ['GET', '/api/v1/comunicacion/soporte', $con(Permission::ComunicacionSoporteShow)],
        'GET /comunicacion/soporte/{reporte}' => ['GET', '/api/v1/comunicacion/soporte/1', $con(Permission::ComunicacionSoporteShow)],
        'PATCH /comunicacion/soporte/{reporte}' => ['PATCH', '/api/v1/comunicacion/soporte/1', $con(Permission::ComunicacionSoporteUpdate)],

        // Preselección - convocatorias (routes/api/preseleccion/convocatorias.api.php)
        'GET /preseleccion/convocatorias' => ['GET', '/api/v1/preseleccion/convocatorias', $con(Permission::PreseleccionConvocatoriaShow)],
        'POST /preseleccion/convocatorias' => ['POST', '/api/v1/preseleccion/convocatorias', $con(Permission::PreseleccionConvocatoriaUpdate)],
        'GET /preseleccion/convocatorias/{convocatoria}' => ['GET', '/api/v1/preseleccion/convocatorias/1', $con(Permission::PreseleccionConvocatoriaShow)],
        'PUT /preseleccion/convocatorias/{convocatoria}' => ['PUT', '/api/v1/preseleccion/convocatorias/1', $con(Permission::PreseleccionConvocatoriaUpdate)],
        'POST /preseleccion/convocatorias/{convocatoria}/abrir' => ['POST', '/api/v1/preseleccion/convocatorias/1/abrir', $con(Permission::PreseleccionConvocatoriaUpdate)],
        'POST /preseleccion/convocatorias/{convocatoria}/cerrar' => ['POST', '/api/v1/preseleccion/convocatorias/1/cerrar', $con(Permission::PreseleccionConvocatoriaUpdate)],
        'DELETE /preseleccion/convocatorias/{convocatoria}' => ['DELETE', '/api/v1/preseleccion/convocatorias/1', $con(Permission::PreseleccionConvocatoriaUpdate)],

        // Preselección - solicitudes (routes/api/preseleccion/solicitudes.api.php)
        'GET /preseleccion/solicitudes' => ['GET', '/api/v1/preseleccion/solicitudes', $con(Permission::PreseleccionSolicitudShow)],
        'GET /preseleccion/solicitudes/exportar' => ['GET', '/api/v1/preseleccion/solicitudes/exportar', $con(Permission::PreseleccionSolicitudShow)],
        'GET /preseleccion/solicitudes/{solicitud}' => ['GET', '/api/v1/preseleccion/solicitudes/1', $con(Permission::PreseleccionSolicitudShow)],
        'PATCH /preseleccion/solicitudes/{solicitud}' => ['PATCH', '/api/v1/preseleccion/solicitudes/1', $con(Permission::PreseleccionSolicitudRevisar)],
        'POST /preseleccion/solicitudes/{solicitud}/estado' => ['POST', '/api/v1/preseleccion/solicitudes/1/estado', $con(Permission::PreseleccionSolicitudRevisar)],
        'POST /preseleccion/solicitudes/{solicitud}/citar' => ['POST', '/api/v1/preseleccion/solicitudes/1/citar', $con(Permission::PreseleccionSolicitudRevisar)],
        'POST /preseleccion/solicitudes/{solicitud}/aceptar' => ['POST', '/api/v1/preseleccion/solicitudes/1/aceptar', $con(Permission::PreseleccionSolicitudAceptar)],
        'POST /preseleccion/solicitudes/{solicitud}/rechazar' => ['POST', '/api/v1/preseleccion/solicitudes/1/rechazar', $con(Permission::PreseleccionSolicitudRevisar)],
        'DELETE /preseleccion/solicitudes/{solicitud}' => ['DELETE', '/api/v1/preseleccion/solicitudes/1', $con(Permission::PreseleccionSolicitudRevisar)],

        // Ayuda interna (routes/api/ayuda.api.php)
        'GET /ayuda/reportes' => ['GET', '/api/v1/ayuda/reportes', fn () => []],
        'POST /ayuda/reportes' => ['POST', '/api/v1/ayuda/reportes', fn () => []],

        // Mi cuenta y guías (routes/api/cuenta.api.php)
        'GET /cuenta/perfil' => ['GET', '/api/v1/cuenta/perfil', fn () => []],
        'PUT /cuenta/perfil' => ['PUT', '/api/v1/cuenta/perfil', fn () => []],
        'PUT /cuenta/password' => ['PUT', '/api/v1/cuenta/password', fn () => []],
        'POST /cuenta/email/solicitar' => ['POST', '/api/v1/cuenta/email/solicitar', fn () => []],
        'POST /cuenta/email/confirmar' => ['POST', '/api/v1/cuenta/email/confirmar', fn () => []],
        'GET /cuenta/sesiones' => ['GET', '/api/v1/cuenta/sesiones', fn () => []],
        'DELETE /cuenta/sesiones/{token}' => ['DELETE', '/api/v1/cuenta/sesiones/1', fn () => []],
        'DELETE /cuenta/sesiones' => ['DELETE', '/api/v1/cuenta/sesiones', fn () => []],
        'PUT /cuenta/tours' => ['PUT', '/api/v1/cuenta/tours', fn () => []],
        'DELETE /cuenta/tours' => ['DELETE', '/api/v1/cuenta/tours', fn () => []],
        'GET /cuenta/notificaciones' => ['GET', '/api/v1/cuenta/notificaciones', fn () => []],
        'PUT /cuenta/notificaciones' => ['PUT', '/api/v1/cuenta/notificaciones', fn () => []],

        // `Broadcast::routes()` registra la autorización de canales con GET y POST
        'GET /broadcasting/auth' => ['GET', '/api/broadcasting/auth', $canalPropio],
        'POST /broadcasting/auth' => ['POST', '/api/broadcasting/auth', $canalPropio],
    ];
}

dataset('rutas privadas', rutasPrivadas());
