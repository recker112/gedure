import { serveAuth } from "../../../test/authBackend";
import { createCuadernoRoutes } from "./cuadernoRoutes";
import { createSabanaRoutes } from "./sabanaRoutes";
import {
  ESTUDIANTES_POR_SECCION_FIXTURE,
  HISTORIAL_INICIAL_FIXTURE,
  NOTAS_LAPSO_INICIALES_FIXTURE,
  PERIODOS_NOTAS_FIXTURE,
  SECCIONES_NOTAS_FIXTURE,
} from "./fixtures";

export {
  ESTUDIANTES_POR_SECCION_FIXTURE,
  HISTORIAL_INICIAL_FIXTURE,
  NOTAS_LAPSO_INICIALES_FIXTURE,
  PERIODOS_NOTAS_FIXTURE,
  SECCIONES_NOTAS_FIXTURE,
} from "./fixtures";

/**
 * Simula los endpoints del módulo Notas + Auth con copias frescas por test.
 */
export function serveNotas(overrides = {}, options = {}) {
  const {
    puedeEditar = true,
    puedeCorregir = false,
  } = options;

  const periodos = PERIODOS_NOTAS_FIXTURE.map((p) => ({
    ...p,
    lapsos: p.lapsos.map((l) => ({ ...l })),
  }));
  const secciones = SECCIONES_NOTAS_FIXTURE.map((s) => ({
    ...s,
    materias: s.materias.map((m) => ({ ...m, profesor: m.profesor ? { ...m.profesor } : null })),
  }));
  const notas = NOTAS_LAPSO_INICIALES_FIXTURE.map((n) => ({ ...n }));
  const historial = HISTORIAL_INICIAL_FIXTURE.map((h) => ({ ...h }));
  let nextNotaId = 6000;
  let nextHistorialId = 9500;

  const findLapso = (lapsoId) => {
    for (const p of periodos) {
      const found = p.lapsos.find((l) => l.id === Number(lapsoId));
      if (found) return { periodo: p, lapso: found };
    }
    return { periodo: null, lapso: null };
  };

  const findEst = (seccionId, inscripcionId) =>
    (ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? []).find(
      (e) => e.inscripcion_id === Number(inscripcionId),
    );

  // `/notas/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId`
  const parsePlanillaPath = (path) => {
    const parts = path.split("/");
    return {
      seccionId: Number.parseInt(parts[3], 10),
      materiaId: Number.parseInt(parts[5], 10),
      lapsoId: Number.parseInt(parts[7], 10),
    };
  };

  return serveAuth({
    "GET /notas/panel": ({ search }) => {
      const periodoId = Number.parseInt(search.get("periodo_escolar_id") ?? "", 10) || null;
      const lapsoId = Number.parseInt(search.get("lapso_id") ?? "", 10) || null;

      const periodo =
        (periodoId ? periodos.find((p) => p.id === periodoId) : null) ??
        periodos.find((p) => p.estado === "activo") ??
        periodos[0] ??
        null;

      if (!periodo) {
        return {
          body: { status: 200, data: { periodos: [], periodo: null, lapso_seleccionado: null, secciones: [] } },
        };
      }

      const lapso =
        (lapsoId ? periodo.lapsos.find((l) => l.id === lapsoId) : null) ??
        periodo.lapsos.find((l) => l.estado === "activo") ??
        periodo.lapsos[0] ??
        null;

      const secList = secciones
        .filter((s) => s.periodo_escolar_id === periodo.id)
        .map((s) => ({
          ...s,
          materias: s.materias.map((m) => ({
            ...m,
            cargadas: lapso
              ? notas.filter((n) => n.seccion_id === s.id && n.materia_id === m.id && n.lapso_id === lapso.id).length
              : 0,
            total_estudiantes: s.inscripciones_count,
          })),
        }));

      return {
        body: {
          status: 200,
          data: {
            periodos: periodos.map(({ id, nombre, estado }) => ({ id, nombre, estado })),
            periodo,
            lapso_seleccionado: lapso,
            secciones: secList,
          },
        },
      };
    },

    "GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}": ({ path }) => {
      const { seccionId, materiaId, lapsoId } = parsePlanillaPath(path);
      const seccion = secciones.find((s) => s.id === seccionId);
      const materia = seccion?.materias.find((m) => m.id === materiaId);
      const { periodo, lapso } = findLapso(lapsoId);

      if (!seccion || !materia || !lapso || !periodo) {
        return { status: 404, body: { status: 404, msg: "No encontrado." } };
      }

      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccion.id] ?? [];
      const filas = inscritos.map((insc) => {
        const nota = notas.find(
          (n) =>
            n.inscripcion_id === insc.inscripcion_id &&
            n.materia_id === materia.id &&
            n.lapso_id === lapso.id,
        );
        return {
          ...insc,
          nota: nota ? { ...nota } : null,
        };
      });

      const lapsoEditable =
        periodo.estado !== "cerrado" && lapso.estado === "activo" && lapso.carga_abierta;

      return {
        body: {
          status: 200,
          data: {
            seccion: {
              id: seccion.id,
              letra: seccion.letra,
              codigo: seccion.codigo,
              grado: seccion.grado,
              plan: seccion.plan,
              nivel: seccion.nivel,
              escala: seccion.escala,
            },
            periodo_escolar: { id: periodo.id, nombre: periodo.nombre, estado: periodo.estado },
            materia: {
              id: materia.id,
              codigo: materia.codigo,
              nombre: materia.nombre,
              nombre_corto: materia.nombre_corto,
              es_pasantia: materia.es_pasantia,
            },
            lapso,
            puede_editar: Boolean(puedeEditar && lapsoEditable),
            puede_corregir: Boolean(puedeCorregir),
            tiene_cuaderno: Boolean(materia.tiene_cuaderno),
            total_estudiantes: filas.length,
            total_cargadas: filas.filter((f) => f.nota !== null).length,
            estudiantes: filas,
          },
        },
      };
    },

    "PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}": ({ path, body }) => {
      const { seccionId, materiaId, lapsoId } = parsePlanillaPath(path);
      const seccion = secciones.find((s) => s.id === seccionId);
      const materia = seccion?.materias.find((m) => m.id === materiaId);
      const { lapso } = findLapso(lapsoId);
      if (!lapso?.carga_abierta) {
        return { status: 422, body: { status: 422, msg: "La carga de notas está cerrada para este lapso." } };
      }

      let saved = 0;
      for (const item of body?.notas ?? []) {
        const existing = notas.find(
          (n) =>
            n.inscripcion_id === Number(item.inscripcion_id) &&
            n.materia_id === materiaId &&
            n.lapso_id === lapsoId,
        );
        const now = new Date().toISOString();
        const est = findEst(seccionId, item.inscripcion_id)?.estudiante;
        const nuevoSnap = {
          nota_numerica: item.nota_numerica ?? null,
          nota_literal: item.nota_literal ?? null,
          descripcion: item.descripcion ?? null,
        };

        if (existing) {
          const prevSnap = {
            nota_numerica: existing.nota_numerica,
            nota_literal: existing.nota_literal,
            descripcion: existing.descripcion,
          };
          Object.assign(existing, nuevoSnap, { origen: "directa", updated_at: now });
          historial.unshift({
            id: nextHistorialId++,
            seccion_id: seccionId,
            entidad_tipo: "nota_lapso",
            entidad_id: existing.id,
            inscripcion_id: existing.inscripcion_id,
            materia_id: materiaId,
            lapso_id: lapsoId,
            accion: "actualizada",
            valor_anterior: prevSnap,
            valor_nuevo: nuevoSnap,
            motivo: null,
            actor: { id: 1, name: "Administrador" },
            estudiante: est,
            materia,
            lapso,
            created_at: now,
          });
        } else {
          const nueva = {
            id: nextNotaId++,
            seccion_id: seccionId,
            inscripcion_id: Number(item.inscripcion_id),
            materia_id: materiaId,
            lapso_id: lapsoId,
            ...nuevoSnap,
            origen: "directa",
            cargada_por: { id: 1, name: "Administrador" },
            updated_at: now,
          };
          notas.push(nueva);
          historial.unshift({
            id: nextHistorialId++,
            seccion_id: seccionId,
            entidad_tipo: "nota_lapso",
            entidad_id: nueva.id,
            inscripcion_id: nueva.inscripcion_id,
            materia_id: materiaId,
            lapso_id: lapsoId,
            accion: "creada",
            valor_anterior: null,
            valor_nuevo: nuevoSnap,
            motivo: null,
            actor: { id: 1, name: "Administrador" },
            estudiante: est,
            materia,
            lapso,
            created_at: now,
          });
        }
        saved++;
      }

      return {
        body: { status: 200, msg: "Calificaciones guardadas correctamente.", data: { saved, unchanged: 0 } },
      };
    },

    "PATCH /notas/lapso/{id}/corregir": ({ path, body }) => {
      const notaId = Number.parseInt(path.split("/")[3], 10);
      const nota = notas.find((n) => n.id === notaId);
      if (!nota) return { status: 404, body: { status: 404, msg: "Nota no encontrada." } };

      const prevSnap = {
        nota_numerica: nota.nota_numerica,
        nota_literal: nota.nota_literal,
        descripcion: nota.descripcion,
      };
      const now = new Date().toISOString();
      if (body.nota_numerica !== undefined) nota.nota_numerica = Number(body.nota_numerica);
      if (body.nota_literal !== undefined) nota.nota_literal = body.nota_literal;
      if (body.descripcion !== undefined) nota.descripcion = body.descripcion;
      nota.origen = "correccion";
      nota.updated_at = now;

      const seccion = secciones.find((s) => s.id === nota.seccion_id);
      const materia = seccion?.materias.find((m) => m.id === nota.materia_id);
      const { lapso } = findLapso(nota.lapso_id);
      const est = findEst(nota.seccion_id, nota.inscripcion_id)?.estudiante;

      historial.unshift({
        id: nextHistorialId++,
        seccion_id: nota.seccion_id,
        entidad_tipo: "nota_lapso",
        entidad_id: nota.id,
        inscripcion_id: nota.inscripcion_id,
        materia_id: nota.materia_id,
        lapso_id: nota.lapso_id,
        accion: "corregida",
        valor_anterior: prevSnap,
        valor_nuevo: {
          nota_numerica: nota.nota_numerica,
          nota_literal: nota.nota_literal,
          descripcion: nota.descripcion,
        },
        motivo: body.motivo,
        actor: { id: 1, name: "Administrador" },
        estudiante: est,
        materia,
        lapso,
        created_at: now,
      });

      return {
        body: { status: 200, msg: "Calificación corregida correctamente.", data: { ...nota } },
      };
    },

    "POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir": ({ path, body }) => {
      const { seccionId, materiaId, lapsoId } = parsePlanillaPath(path);
      const now = new Date().toISOString();
      const nueva = {
        id: nextNotaId++,
        seccion_id: seccionId,
        inscripcion_id: Number(body.inscripcion_id),
        materia_id: materiaId,
        lapso_id: lapsoId,
        nota_numerica: body.nota_numerica ?? null,
        nota_literal: body.nota_literal ?? null,
        descripcion: body.descripcion ?? null,
        origen: "correccion",
        cargada_por: { id: 1, name: "Administrador" },
        updated_at: now,
      };
      notas.push(nueva);

      const seccion = secciones.find((s) => s.id === seccionId);
      const materia = seccion?.materias.find((m) => m.id === materiaId);
      const { lapso } = findLapso(lapsoId);
      const est = findEst(seccionId, nueva.inscripcion_id)?.estudiante;

      historial.unshift({
        id: nextHistorialId++,
        seccion_id: seccionId,
        entidad_tipo: "nota_lapso",
        entidad_id: nueva.id,
        inscripcion_id: nueva.inscripcion_id,
        materia_id: materiaId,
        lapso_id: lapsoId,
        accion: "corregida",
        valor_anterior: null,
        valor_nuevo: {
          nota_numerica: nueva.nota_numerica,
          nota_literal: nueva.nota_literal,
          descripcion: nueva.descripcion,
        },
        motivo: body.motivo,
        actor: { id: 1, name: "Administrador" },
        estudiante: est,
        materia,
        lapso,
        created_at: now,
      });

      return {
        body: { status: 200, msg: "Calificación corregida correctamente.", data: nueva },
      };
    },

    "GET /notas/secciones/{seccionId}/historial": ({ path, search }) => {
      const seccionId = Number.parseInt(path.split("/")[3], 10);
      const matId = Number.parseInt(search.get("materia_id") ?? "", 10) || null;
      const lapId = Number.parseInt(search.get("lapso_id") ?? "", 10) || null;

      const filtered = historial.filter(
        (h) =>
          h.seccion_id === seccionId &&
          (!matId || h.materia_id === matId) &&
          (!lapId || h.lapso_id === lapId),
      );

      return {
        body: { status: 200, data: filtered, next_cursor: null },
      };
    },

    ...createCuadernoRoutes({
      secciones,
      notas,
      historial,
      findLapso,
      findEst,
      puedeEditar,
      nextIds: {
        nota: () => nextNotaId++,
        historial: () => nextHistorialId++,
      },
    }),

    ...createSabanaRoutes({
      periodos,
      secciones,
      notas,
      puedeEditar,
    }),

    ...overrides,
  });
}
