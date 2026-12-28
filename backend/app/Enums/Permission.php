<?php

namespace App\Enums;

/**
 * Catálogo único de permisos (spatie/laravel-permission, guard `web`).
 *
 * Convención `modulo.recurso.accion`: módulo como su carpeta de rutas
 * (`usuarios`, `academico`, `notas`...), recurso en singular y en español sin
 * tildes, y acción `show` (ver/listar), `create`, `update`, `destroy` o un verbo
 * de dominio en `snake_case` (`abrir`, `cerrar`, `importar`). Gedure es una sola
 * app: no hay `<modulo>.access`.
 *
 * Cada módulo añade aquí sus permisos al implementarse. `php artisan
 * permissions:sync` lleva este catálogo a la base de datos y borra los permisos
 * que ya no estén aquí. Ver docs/backend/permisos.md.
 */
enum Permission: string
{
    // ── Usuarios ─────────────────────────────────────────────────────────
    case UsuariosUsuarioShow = 'usuarios.usuario.show'; // ver usuarios y el catálogo de roles y permisos
    case UsuariosRolUpdate = 'usuarios.rol.update'; // asignar y quitar roles (también en bloque)
    case UsuariosPermisoUpdate = 'usuarios.permiso.update'; // asignar y quitar permisos directos
    case UsuariosUsuarioCreate = 'usuarios.usuario.create'; // dar de alta y reenviar la activación
    case UsuariosUsuarioUpdate = 'usuarios.usuario.update'; // editar datos, suspender/reactivar, cerrar sus sesiones
    case UsuariosUsuarioDestroy = 'usuarios.usuario.destroy'; // dar de baja y restaurar
    case UsuariosUsuarioImportar = 'usuarios.usuario.importar'; // plantilla e importación masiva
    case UsuariosEstudianteShow = 'usuarios.estudiante.show'; // listar y ver todos los estudiantes
    case UsuariosEstudianteCreate = 'usuarios.estudiante.create'; // alta de estudiantes
    case UsuariosEstudianteUpdate = 'usuarios.estudiante.update'; // editar estudiante y sus vínculos con representantes
    case UsuariosEstudianteDestroy = 'usuarios.estudiante.destroy'; // borrar un alta errónea
    case UsuariosEstudianteExportar = 'usuarios.estudiante.exportar'; // Excel de estudiantes

    // ── Mis estudiantes (representante) ──────────────────────────────────
    case MisEstudiantesEstudianteShow = 'mis-estudiantes.estudiante.show'; // solo los propios (pertenencia → 404)

    // ── Académico ────────────────────────────────────────────────────────
    case AcademicoPeriodoShow = 'academico.periodo.show'; // ver periodos escolares y lapsos
    case AcademicoPeriodoCreate = 'academico.periodo.create'; // crear periodo escolar (con sus 3 lapsos)
    case AcademicoPeriodoUpdate = 'academico.periodo.update'; // editar periodo, activarlo, cerrarlo y transición
    case AcademicoPeriodoDestroy = 'academico.periodo.destroy'; // eliminar periodo en borrador sin secciones
    case AcademicoLapsoAbrir = 'academico.lapso.abrir'; // activar un lapso y abrir la carga de notas
    case AcademicoLapsoCerrar = 'academico.lapso.cerrar'; // cerrar la carga de notas y cerrar un lapso
    case AcademicoPlanShow = 'academico.plan.show'; // ver planes de estudio, grados, materias y pensum
    case AcademicoPlanCreate = 'academico.plan.create'; // crear planes, grados y materias
    case AcademicoPlanUpdate = 'academico.plan.update'; // editar planes, grados, pensum y catálogo de materias
    case AcademicoPlanDestroy = 'academico.plan.destroy'; // eliminar planes, grados o materias sin uso
    case AcademicoSeccionShow = 'academico.seccion.show'; // ver secciones (acotado a asignadas para profesor)
    case AcademicoSeccionCreate = 'academico.seccion.create'; // crear secciones
    case AcademicoSeccionUpdate = 'academico.seccion.update'; // editar secciones y asignaciones profesor–materia
    case AcademicoSeccionDestroy = 'academico.seccion.destroy'; // eliminar secciones sin inscripciones ni asignaciones
    case AcademicoInscripcionShow = 'academico.inscripcion.show'; // ver todas las inscripciones y materias pendientes
    case AcademicoInscripcionCreate = 'academico.inscripcion.create'; // inscribir estudiantes y registrar pendientes
    case AcademicoInscripcionUpdate = 'academico.inscripcion.update'; // cambiar sección, ordenar lista, retirar, resolver pendientes
    case AcademicoInscripcionDestroy = 'academico.inscripcion.destroy'; // borrar una inscripción errónea sin notas

    // ── Notas ────────────────────────────────────────────────────────────
    case NotasNotaShow = 'notas.nota.show'; // ver todas las notas, cuadernos, sábanas e historial
    case NotasNotaUpdate = 'notas.nota.update'; // cargar y editar notas en lapsos con carga abierta (acotado al profesor)
    case NotasNotaCorregir = 'notas.nota.corregir'; // corregir notas con carga o lapso cerrado (con motivo)
    case NotasRevisionUpdate = 'notas.revision.update'; // registrar revisiones finales y momentos de materias pendientes
    case NotasSabanaExportar = 'notas.sabana.exportar'; // exportar sábana digital por sección a Excel

    // ── Documentos ───────────────────────────────────────────────────────
    case DocumentosBoletaShow = 'documentos.boleta.show'; // listar boletas, lotes y descargar PDFs/ZIPs (acotado a docente guía)
    case DocumentosBoletaGenerar = 'documentos.boleta.generar'; // generar o actualizar boletas PDF (individual, sección o periodo)
    case DocumentosBoletaPublicar = 'documentos.boleta.publicar'; // publicar y despublicar boletas para representantes
    case DocumentosOficialShow = 'documentos.oficial.show'; // ver historial y descargar documentos oficiales emitidos
    case DocumentosOficialGenerar = 'documentos.oficial.generar'; // emitir resumen final, notas certificadas y constancias
    case DocumentosPlantillaUpdate = 'documentos.plantilla.update'; // gestionar plantillas Word (.docx) oficiales
    case DocumentosPlantelUpdate = 'documentos.plantel.update'; // editar datos del plantel, autoridades y escudo

    // ── Finanzas ─────────────────────────────────────────────────────────
    case FinanzasDeudaShow = 'finanzas.deuda.show'; // listar/ver deudas, resumen, lotes y morosidad
    case FinanzasDeudaCreate = 'finanzas.deuda.create'; // crear deudas individuales y lotes masivos
    case FinanzasDeudaUpdate = 'finanzas.deuda.update'; // abonar, exonerar, anular deudas y gestionar exenciones
    case FinanzasConceptoUpdate = 'finanzas.concepto.update'; // gestionar conceptos de cobro y tarifas
    case FinanzasMonederoShow = 'finanzas.monedero.show'; // listar y ver saldo y movimientos de monederos
    case FinanzasMonederoUpdate = 'finanzas.monedero.update'; // créditos y débitos manuales en monederos
    case FinanzasMonederoTransferir = 'finanzas.monedero.transferir'; // transferir saldo entre cuentas desde administración
    case FinanzasTasaUpdate = 'finanzas.tasa.update'; // sincronizar o registrar la tasa oficial del BCV
    case FinanzasConfiguracionUpdate = 'finanzas.configuracion.update'; // editar configuración financiera y política de mora
    case FinanzasPagoShow = 'finanzas.pago.show'; // listar y ver pagos reportados, comprobantes, conciliaciones y movimientos bancarios
    case FinanzasPagoVerificar = 'finanzas.pago.verificar'; // aprobar/rechazar pagos, re-conciliar e ignorar/restaurar movimientos bancarios
    case FinanzasConciliacionCreate = 'finanzas.conciliacion.create'; // descargar plantilla, previsualizar y cargar estados de cuenta

    // ── Mis finanzas (representante) ─────────────────────────────────────
    case MisFinanzasCuentaShow = 'mis-finanzas.cuenta.show'; // ver saldo, deudas y movimientos propios y pagar con monedero
    case MisFinanzasMonederoTransferir = 'mis-finanzas.monedero.transferir'; // transferir saldo propio por cédula exacta (si está activo)
    case MisFinanzasPagoCreate = 'mis-finanzas.pago.create'; // reportar pagos con comprobante y cancelar pagos propios pendientes o en revisión

    // ── Comunicación ─────────────────────────────────────────────────────
    case ComunicacionNoticiaShow = 'comunicacion.noticia.show'; // listar y ver noticias (borradores, privadas y archivadas) y sus imágenes
    case ComunicacionNoticiaCreate = 'comunicacion.noticia.create'; // crear noticias en borrador
    case ComunicacionNoticiaUpdate = 'comunicacion.noticia.update'; // editar, publicar, archivar y gestionar portada/galería
    case ComunicacionNoticiaDestroy = 'comunicacion.noticia.destroy'; // eliminar noticias (baja lógica)
    case ComunicacionComunicadoShow = 'comunicacion.comunicado.show'; // listar y ver comunicados, audiencia y lecturas
    case ComunicacionComunicadoCreate = 'comunicacion.comunicado.create'; // crear borradores de comunicados
    case ComunicacionComunicadoUpdate = 'comunicacion.comunicado.update'; // editar, publicar/enviar y archivar comunicados
    case ComunicacionComunicadoDestroy = 'comunicacion.comunicado.destroy'; // eliminar comunicados en borrador o archivados
    case ComunicacionSoporteShow = 'comunicacion.soporte.show'; // listar y ver bandeja unificada de soporte y contacto web
    case ComunicacionSoporteUpdate = 'comunicacion.soporte.update'; // cambiar estado y responder reportes de soporte/contacto

    // ── Preselección ─────────────────────────────────────────────────────
    case PreseleccionConvocatoriaShow = 'preseleccion.convocatoria.show'; // listar y ver convocatorias, grados ofertados y cupos
    case PreseleccionConvocatoriaUpdate = 'preseleccion.convocatoria.update'; // crear, editar, abrir, cerrar y eliminar convocatorias y cupos
    case PreseleccionSolicitudShow = 'preseleccion.solicitud.show'; // listar, ver y exportar solicitudes de preselección
    case PreseleccionSolicitudRevisar = 'preseleccion.solicitud.revisar'; // editar solicitudes, cambiar estado, citar, rechazar y eliminar
    case PreseleccionSolicitudAceptar = 'preseleccion.solicitud.aceptar'; // aceptar solicitudes (alta atómica de representante, estudiante e inscripción)

    /**
     * Nombres de todos los permisos del catálogo, en su orden.
     *
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** Módulo al que pertenece (primer segmento del nombre). */
    public function modulo(): string
    {
        return strtok($this->value, '.');
    }
}
