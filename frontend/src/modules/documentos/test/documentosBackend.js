import { serveAuth } from "../../../test/authBackend";
import {
  BOLETAS_SECCION_FIXTURE,
  DOCUMENTOS_OFICIALES_FIXTURE,
  ESTUDIANTES_OFICIALES_FIXTURE,
  PERIODOS_BOLETAS_FIXTURE,
  PLANTEL_FIXTURE,
  PLANTILLAS_FIXTURE,
  SECCIONES_BOLETAS_FIXTURE,
} from "./fixtures";

export {
  BOLETAS_SECCION_FIXTURE,
  DOCUMENTOS_OFICIALES_FIXTURE,
  ESTUDIANTES_OFICIALES_FIXTURE,
  PERIODOS_BOLETAS_FIXTURE,
  PLANTEL_FIXTURE,
  PLANTILLAS_FIXTURE,
  SECCIONES_BOLETAS_FIXTURE,
} from "./fixtures";

function cloneBoletasState() {
  const estudiantes = BOLETAS_SECCION_FIXTURE.estudiantes.map((f) => ({
    ...f,
    estudiante: { ...f.estudiante },
    boleta: f.boleta ? { ...f.boleta } : null,
  }));
  return {
    seccion: { ...BOLETAS_SECCION_FIXTURE.seccion },
    lapsos: BOLETAS_SECCION_FIXTURE.lapsos.map((l) => ({ ...l })),
    lapso_sugerido: BOLETAS_SECCION_FIXTURE.lapso_sugerido,
    lote_activo: null,
    estudiantes,
  };
}

function summarizeBoletas(state) {
  const generadas = state.estudiantes.filter((f) => f.boleta).length;
  const publicadas = state.estudiantes.filter((f) => f.boleta?.estado === "publicada").length;
  const desactualizadas = state.estudiantes.filter((f) => f.boleta?.desactualizada).length;
  return {
    ...state,
    resumen: {
      total_estudiantes: state.estudiantes.length,
      generadas,
      publicadas,
      desactualizadas,
    },
  };
}

/**
 * Simula los endpoints del módulo Documentos + Auth con estado fresco por test.
 */
export function serveDocumentos(overrides = {}) {
  let plantel = {
    ...PLANTEL_FIXTURE,
    actualizada_por: PLANTEL_FIXTURE.actualizada_por ? { ...PLANTEL_FIXTURE.actualizada_por } : null,
  };
  const boletasState = cloneBoletasState();
  let nextBoletaId = 600;
  let nextLoteId = 900;
  let lotePollCount = 0;
  const oficiales = DOCUMENTOS_OFICIALES_FIXTURE.map((d) => ({ ...d }));
  let nextOficialId = 810;
  let oficialPollCount = 0;

  const plantillas = PLANTILLAS_FIXTURE.map((p) => ({
    ...p,
    variables_detectadas: [...p.variables_detectadas],
    variables_desconocidas: [...p.variables_desconocidas],
    marcadores_disponibles: p.marcadores_disponibles.map((g) => ({
      ...g,
      marcadores: g.marcadores.map((m) => ({ ...m })),
    })),
    actualizada_por: p.actualizada_por ? { ...p.actualizada_por } : null,
  }));

  const findPlantilla = (path) => {
    const id = Number.parseInt(path.split("/")[3], 10);
    return plantillas.find((p) => p.id === id);
  };

  return serveAuth({
    "GET /documentos/plantel": () => ({
      body: { status: 200, data: { ...plantel } },
    }),

    "PUT /documentos/plantel": ({ body }) => {
      plantel = {
        ...plantel,
        ...body,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Datos del plantel actualizados correctamente.",
          data: { ...plantel },
        },
      };
    },

    "GET /documentos/plantel/escudo": () => ({
      status: 200,
      body: "PNG",
    }),

    "POST /documentos/plantel/escudo": ({ body }) => {
      const escudo = body instanceof FormData ? body.get("escudo") : null;
      if (!escudo) {
        return {
          status: 422,
          body: { status: 422, msg: "Debes adjuntar una imagen.", errors: { escudo: ["Campo requerido"] } },
        };
      }
      plantel = {
        ...plantel,
        tiene_escudo: true,
        tiene_escudo_personalizado: true,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Escudo del plantel actualizado correctamente.",
          data: { ...plantel },
        },
      };
    },

    "DELETE /documentos/plantel/escudo": () => {
      plantel = {
        ...plantel,
        tiene_escudo: true,
        tiene_escudo_personalizado: false,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Escudo base restaurado correctamente.",
          data: { ...plantel },
        },
      };
    },

    "GET /documentos/plantillas": () => ({
      body: {
        status: 200,
        data: plantillas.map((p) => ({
          ...p,
          variables_detectadas: [...p.variables_detectadas],
          variables_desconocidas: [...p.variables_desconocidas],
        })),
      },
    }),

    "POST /documentos/plantillas/{id}/archivo": ({ path, body }) => {
      const plantilla = findPlantilla(path);
      if (!plantilla) return { status: 404, body: { status: 404, msg: "Plantilla no encontrada." } };
      const archivo = body instanceof FormData ? body.get("archivo") : null;
      if (!archivo) {
        return {
          status: 422,
          body: { status: 422, msg: "Debes adjuntar un archivo .docx.", errors: { archivo: ["Campo requerido"] } },
        };
      }
      plantilla.es_personalizada = true;
      plantilla.nombre_original = archivo.name ?? "personalizada.docx";
      plantilla.variables_detectadas = ["plantel_nombre", "director_nombre", "est_num"];
      plantilla.variables_desconocidas = [];
      plantilla.actualizada_por = { id: 1, name: "Administrador" };
      plantilla.updated_at = new Date().toISOString();
      return {
        body: {
          status: 200,
          msg: "Plantilla actualizada correctamente.",
          data: { ...plantilla },
        },
      };
    },

    "DELETE /documentos/plantillas/{id}/archivo": ({ path }) => {
      const plantilla = findPlantilla(path);
      if (!plantilla) return { status: 404, body: { status: 404, msg: "Plantilla no encontrada." } };
      plantilla.es_personalizada = false;
      plantilla.nombre_original = null;
      plantilla.variables_desconocidas = [];
      plantilla.actualizada_por = { id: 1, name: "Administrador" };
      plantilla.updated_at = new Date().toISOString();
      return {
        body: {
          status: 200,
          msg: "Plantilla base restaurada correctamente.",
          data: { ...plantilla },
        },
      };
    },

    "GET /documentos/plantillas/{id}/descargar": () => ({
      status: 200,
      body: "DOCX",
    }),

    "GET /academico/periodos": () => ({
      body: { status: 200, data: PERIODOS_BOLETAS_FIXTURE },
    }),

    "GET /academico/secciones": () => ({
      body: { status: 200, data: SECCIONES_BOLETAS_FIXTURE },
    }),

    "GET /documentos/boletas/secciones/{seccionId}": () => ({
      body: { status: 200, data: summarizeBoletas(boletasState) },
    }),

    "POST /documentos/boletas/secciones/{seccionId}/lotes": ({ body }) => {
      lotePollCount = 0;
      const lote = {
        id: nextLoteId++,
        seccion_id: 10,
        periodo_escolar_id: 1,
        lapso_hasta: body?.lapso_hasta ?? 1,
        estado: "procesando",
        en_curso: true,
        publicar_al_terminar: Boolean(body?.publicar_al_terminar),
        observacion: body?.observacion ?? null,
        total: boletasState.estudiantes.length,
        procesadas: 1,
        fallidas: 0,
        error: null,
      };
      boletasState.lote_activo = lote;
      return { status: 202, body: { status: 202, msg: "Lote de boletas encolado.", data: lote } };
    },

    "POST /documentos/boletas/periodos/{periodoId}/lotes": ({ body }) => {
      const lote = {
        id: nextLoteId++,
        seccion_id: 10,
        periodo_escolar_id: 1,
        lapso_hasta: body?.lapso_hasta ?? 1,
        estado: "pendiente",
        en_curso: true,
        publicar_al_terminar: Boolean(body?.publicar_al_terminar),
        total: boletasState.estudiantes.length,
        procesadas: 0,
        fallidas: 0,
      };
      boletasState.lote_activo = lote;
      return {
        status: 202,
        body: { status: 202, msg: "Se encoló 1 lote para el periodo.", data: { creados: 1, omitidos: 0, lotes: [lote] } },
      };
    },

    "GET /documentos/boletas/lotes/{loteId}": () => {
      lotePollCount += 1;
      const current = boletasState.lote_activo;
      if (!current) return { status: 404, body: { status: 404, msg: "Lote no encontrado." } };
      if (lotePollCount >= 2) {
        boletasState.lote_activo = {
          ...current,
          estado: "completado",
          en_curso: false,
          procesadas: current.total,
        };
      }
      return { body: { status: 200, data: boletasState.lote_activo } };
    },

    "POST /documentos/boletas/inscripciones/{inscripcionId}": ({ path, body }) => {
      const inscId = Number.parseInt(path.split("/")[4], 10);
      const fila = boletasState.estudiantes.find((f) => f.inscripcion_id === inscId);
      if (!fila) return { status: 404, body: { status: 404, msg: "Inscripción no encontrada." } };
      fila.boleta = {
        id: fila.boleta?.id ?? nextBoletaId++,
        inscripcion_id: inscId,
        seccion_id: 10,
        periodo_escolar_id: 1,
        lapso_hasta: body?.lapso_hasta ?? 1,
        estado: fila.boleta?.estado ?? "borrador",
        observacion: body?.observacion ?? null,
        desactualizada: false,
        generada_at: new Date().toISOString(),
        publicada_at: fila.boleta?.publicada_at ?? null,
      };
      return { body: { status: 200, msg: "Boleta generada correctamente.", data: fila.boleta } };
    },

    "POST /documentos/boletas/secciones/{seccionId}/publicar": () => {
      let actualizadas = 0;
      for (const f of boletasState.estudiantes) {
        if (f.boleta && f.boleta.estado !== "publicada") {
          f.boleta.estado = "publicada";
          f.boleta.publicada_at = new Date().toISOString();
          actualizadas += 1;
        }
      }
      return { body: { status: 200, msg: `${actualizadas} boleta(s) publicada(s).`, data: { actualizadas } } };
    },

    "POST /documentos/boletas/secciones/{seccionId}/despublicar": () => {
      let actualizadas = 0;
      for (const f of boletasState.estudiantes) {
        if (f.boleta?.estado === "publicada") {
          f.boleta.estado = "borrador";
          f.boleta.publicada_at = null;
          actualizadas += 1;
        }
      }
      return { body: { status: 200, msg: `${actualizadas} boleta(s) despublicada(s).`, data: { actualizadas } } };
    },

    "POST /documentos/boletas/periodos/{periodoId}/publicar": () => ({
      body: { status: 200, msg: "Boletas del periodo publicadas.", data: { actualizadas: 1 } },
    }),

    "POST /documentos/boletas/periodos/{periodoId}/despublicar": () => ({
      body: { status: 200, msg: "Boletas del periodo despublicadas.", data: { actualizadas: 1 } },
    }),

    "POST /documentos/boletas/{boletaId}/publicar": ({ path }) => {
      const boletaId = Number.parseInt(path.split("/")[3], 10);
      const fila = boletasState.estudiantes.find((f) => f.boleta?.id === boletaId);
      if (!fila) return { status: 404, body: { status: 404, msg: "Boleta no encontrada." } };
      fila.boleta.estado = "publicada";
      fila.boleta.publicada_at = new Date().toISOString();
      return { body: { status: 200, msg: "Boleta publicada.", data: fila.boleta } };
    },

    "POST /documentos/boletas/{boletaId}/despublicar": ({ path }) => {
      const boletaId = Number.parseInt(path.split("/")[3], 10);
      const fila = boletasState.estudiantes.find((f) => f.boleta?.id === boletaId);
      if (!fila) return { status: 404, body: { status: 404, msg: "Boleta no encontrada." } };
      fila.boleta.estado = "borrador";
      fila.boleta.publicada_at = null;
      return { body: { status: 200, msg: "Boleta despublicada.", data: fila.boleta } };
    },

    "GET /documentos/boletas/{boletaId}/descargar": () => ({
      status: 200,
      body: "PDF",
    }),

    "GET /documentos/boletas/secciones/{seccionId}/zip": () => ({
      status: 200,
      body: "ZIP",
    }),

    "GET /estudiantes": ({ search }) => {
      const q = (search.get("q") ?? "").trim().toLowerCase();
      const items = q
        ? ESTUDIANTES_OFICIALES_FIXTURE.filter(
            (e) =>
              e.nombre_completo.toLowerCase().includes(q) ||
              e.cedula.includes(q),
          )
        : ESTUDIANTES_OFICIALES_FIXTURE;
      return {
        body: {
          status: 200,
          data: items,
          meta: { current_page: 1, last_page: 1, per_page: 10, total: items.length, from: items.length ? 1 : 0, to: items.length },
        },
      };
    },

    "GET /estudiantes/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = ESTUDIANTES_OFICIALES_FIXTURE.find((e) => e.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "No encontrado." } };
      return { body: { status: 200, data: found } };
    },

    "GET /documentos/oficiales": ({ search }) => {
      const tipo = search.get("tipo") ?? "";
      const estado = search.get("estado") ?? "";
      const filtered = oficiales.filter((d) => (!tipo || d.tipo === tipo) && (!estado || d.estado === estado));
      return {
        body: {
          status: 200,
          data: filtered,
          meta: { current_page: 1, last_page: 1, per_page: 20, total: filtered.length },
        },
      };
    },

    "GET /documentos/oficiales/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const doc = oficiales.find((d) => d.id === id);
      if (!doc) return { status: 404, body: { status: 404, msg: "No encontrado." } };
      if (doc.en_curso) {
        oficialPollCount += 1;
        if (oficialPollCount >= 2) {
          doc.estado = "completado";
          doc.en_curso = false;
          doc.descargable = true;
          doc.emitido_at = new Date().toISOString();
        }
      }
      return { body: { status: 200, data: { ...doc } } };
    },

    "POST /documentos/oficiales/resumen-final": ({ body }) => {
      oficialPollCount = 0;
      const doc = {
        id: nextOficialId++,
        tipo: "resumen_final",
        tipo_label: "Resumen Final de Evaluación",
        estado: "procesando",
        en_curso: true,
        descargable: false,
        nombre_descarga: "resumen-final-1er-ano-a-2025-2026.docx",
        parametros: body,
        error: null,
        periodo: { id: 1, nombre: "2025-2026" },
        seccion: { id: body?.seccion_id ?? 10, letra: "A", grado: "1.er Año" },
        estudiante: null,
        emitido_por: { id: 1, name: "Administrador" },
        emitido_at: null,
        created_at: new Date().toISOString(),
      };
      oficiales.unshift(doc);
      return { status: 202, body: { status: 202, msg: "Resumen Final encolado.", data: { ...doc } } };
    },

    "POST /documentos/oficiales/notas-certificadas": ({ body }) => {
      const est = ESTUDIANTES_OFICIALES_FIXTURE.find((e) => e.id === body?.estudiante_id);
      const doc = {
        id: nextOficialId++,
        tipo: "notas_certificadas",
        tipo_label: "Notas Certificadas",
        estado: "completado",
        en_curso: false,
        descargable: true,
        nombre_descarga: `notas-certificadas-${est?.cedula ?? "est"}.docx`,
        parametros: body,
        error: null,
        periodo: null,
        seccion: null,
        estudiante: est ?? null,
        emitido_por: { id: 1, name: "Administrador" },
        emitido_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      oficiales.unshift(doc);
      return { status: 201, body: { status: 201, msg: "Notas Certificadas emitidas.", data: { ...doc } } };
    },

    "POST /documentos/oficiales/constancia-estudios": ({ body }) => {
      const est = ESTUDIANTES_OFICIALES_FIXTURE.find((e) => e.id === body?.estudiante_id);
      const doc = {
        id: nextOficialId++,
        tipo: "constancia_estudios",
        tipo_label: "Constancia de Estudios",
        estado: "completado",
        en_curso: false,
        descargable: true,
        nombre_descarga: `constancia-estudios-${est?.cedula ?? "est"}.docx`,
        parametros: body,
        error: null,
        periodo: { id: body?.periodo_escolar_id ?? 1, nombre: "2025-2026" },
        seccion: { id: 10, letra: "A", grado: "1.er Año" },
        estudiante: est ?? null,
        emitido_por: { id: 1, name: "Administrador" },
        emitido_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      oficiales.unshift(doc);
      return { status: 201, body: { status: 201, msg: "Constancia de Estudios emitida.", data: { ...doc } } };
    },

    "GET /documentos/oficiales/{id}/descargar": () => ({
      status: 200,
      body: "DOCX",
    }),

    ...overrides,
  });
}
