import { ESTUDIANTES_POR_SECCION_FIXTURE } from "./fixtures";

export const EVALUACIONES_PARCIALES_FIXTURE = [
  {
    id: 7001,
    seccion_id: 10,
    materia_id: 50,
    lapso_id: 102,
    titulo: "Taller 1",
    fecha: "2026-12-02",
    porcentaje: 40,
    orden: 1,
  },
  {
    id: 7002,
    seccion_id: 10,
    materia_id: 50,
    lapso_id: 102,
    titulo: "Examen final",
    fecha: "2026-12-12",
    porcentaje: 60,
    orden: 2,
  },
];

export const CALIFICACIONES_PARCIALES_FIXTURE = [
  { id: 8001, evaluacion_parcial_id: 7001, inscripcion_id: 1001, nota_numerica: 18, observacion: null },
  { id: 8002, evaluacion_parcial_id: 7002, inscripcion_id: 1001, nota_numerica: 15, observacion: null },
];

function definitivaDesdeParciales(items, tratarVaciasComoCero) {
  if (items.length === 0) return null;
  let total = 0;
  for (const item of items) {
    if (item.nota === null || item.nota === undefined) {
      if (!tratarVaciasComoCero) return null;
    } else {
      total += Number(item.nota) * (Number(item.porcentaje) / 100);
    }
  }
  return Math.min(20, Math.max(1, Math.floor(total + 0.5)));
}

/**
 * Rutas simuladas del Cuaderno de evaluaciones (`/notas/cuaderno/*`).
 */
export function createCuadernoRoutes({
  secciones,
  notas,
  historial,
  findLapso,
  findEst,
  puedeEditar,
  nextIds,
}) {
  const evaluaciones = EVALUACIONES_PARCIALES_FIXTURE.map((e) => ({ ...e }));
  const calificaciones = CALIFICACIONES_PARCIALES_FIXTURE.map((c) => ({ ...c }));
  let nextEvalId = 7100;
  let nextCalId = 8100;

  // `/notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`
  const parseTarget = (path) => {
    const parts = path.split("/");
    return {
      seccionId: Number.parseInt(parts[4], 10),
      materiaId: Number.parseInt(parts[6], 10),
      lapsoId: Number.parseInt(parts[8], 10),
    };
  };

  const evalIdFromPath = (path) => Number.parseInt(path.split("/")[4], 10);

  return {
    "GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}": ({ path }) => {
      const { seccionId, materiaId, lapsoId } = parseTarget(path);
      const seccion = secciones.find((s) => s.id === seccionId);
      const { periodo, lapso } = findLapso(lapsoId);
      if (!seccion || !lapso || !periodo) {
        return { status: 404, body: { status: 404, msg: "No encontrado." } };
      }

      const evals = evaluaciones
        .filter((e) => e.seccion_id === seccionId && e.materia_id === materiaId && e.lapso_id === lapsoId)
        .sort((a, b) => a.orden - b.orden || a.id - b.id);

      const porcentajeTotal = evals.reduce((sum, e) => sum + e.porcentaje, 0);
      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? [];

      const estudiantes = inscritos.map((insc) => {
        const celdas = {};
        const items = [];
        let acumulado = 0;
        let faltantes = 0;

        for (const ev of evals) {
          const cal = calificaciones.find(
            (c) => c.evaluacion_parcial_id === ev.id && c.inscripcion_id === insc.inscripcion_id,
          );
          if (cal) {
            acumulado += cal.nota_numerica * (ev.porcentaje / 100);
            celdas[ev.id] = { id: cal.id, nota_numerica: cal.nota_numerica, observacion: cal.observacion };
            items.push({ porcentaje: ev.porcentaje, nota: cal.nota_numerica });
          } else {
            faltantes += 1;
            celdas[ev.id] = null;
            items.push({ porcentaje: ev.porcentaje, nota: null });
          }
        }

        const notaActual = notas.find(
          (n) =>
            n.inscripcion_id === insc.inscripcion_id &&
            n.materia_id === materiaId &&
            n.lapso_id === lapsoId,
        );

        return {
          ...insc,
          calificaciones: celdas,
          acumulado: Math.round(acumulado * 100) / 100,
          faltantes,
          nota_proyectada:
            porcentajeTotal === 100 ? definitivaDesdeParciales(items, false) : null,
          nota_proyectada_con_ceros:
            porcentajeTotal === 100 ? definitivaDesdeParciales(items, true) : null,
          nota_lapso_actual: notaActual?.nota_numerica ?? null,
        };
      });

      const lapsoAbierto = periodo.estado !== "cerrado" && lapso.estado !== "cerrado";
      const puedeVolcar =
        puedeEditar &&
        porcentajeTotal === 100 &&
        periodo.estado !== "cerrado" &&
        lapso.estado === "activo" &&
        Boolean(lapso.carga_abierta);

      return {
        body: {
          status: 200,
          data: {
            seccion_id: seccionId,
            materia_id: materiaId,
            lapso_id: lapsoId,
            porcentaje_total: porcentajeTotal,
            porcentaje_disponible: Math.max(0, 100 - porcentajeTotal),
            puede_editar: Boolean(puedeEditar && lapsoAbierto),
            puede_volcar: puedeVolcar,
            evaluaciones: evals,
            estudiantes,
          },
        },
      };
    },

    "POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones": ({ path, body }) => {
      const { seccionId, materiaId, lapsoId } = parseTarget(path);
      const evals = evaluaciones.filter(
        (e) => e.seccion_id === seccionId && e.materia_id === materiaId && e.lapso_id === lapsoId,
      );
      const suma = evals.reduce((s, e) => s + e.porcentaje, 0);
      if (suma + Number(body.porcentaje) > 100) {
        return { status: 422, body: { status: 422, msg: "La suma de porcentajes no puede superar 100%." } };
      }

      const nueva = {
        id: nextEvalId++,
        seccion_id: seccionId,
        materia_id: materiaId,
        lapso_id: lapsoId,
        titulo: body.titulo,
        fecha: body.fecha ?? null,
        porcentaje: Number(body.porcentaje),
        orden: evals.length + 1,
      };
      evaluaciones.push(nueva);

      return {
        status: 201,
        body: { status: 201, msg: "Evaluación parcial creada.", data: nueva },
      };
    },

    "PATCH /notas/cuaderno/evaluaciones/{id}": ({ path, body }) => {
      const ev = evaluaciones.find((e) => e.id === evalIdFromPath(path));
      if (!ev) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      if (body.titulo !== undefined) ev.titulo = body.titulo;
      if (body.porcentaje !== undefined) ev.porcentaje = Number(body.porcentaje);
      if (body.fecha !== undefined) ev.fecha = body.fecha;

      return {
        body: { status: 200, msg: "Evaluación parcial actualizada.", data: { ...ev } },
      };
    },

    "DELETE /notas/cuaderno/evaluaciones/{id}": ({ path }) => {
      const id = evalIdFromPath(path);
      const idx = evaluaciones.findIndex((e) => e.id === id);
      if (idx === -1) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      evaluaciones.splice(idx, 1);
      for (let i = calificaciones.length - 1; i >= 0; i -= 1) {
        if (calificaciones[i].evaluacion_parcial_id === id) calificaciones.splice(i, 1);
      }

      return { body: { status: 200, msg: "Evaluación parcial eliminada." } };
    },

    "PUT /notas/cuaderno/evaluaciones/{id}/calificaciones": ({ path, body }) => {
      const evalId = evalIdFromPath(path);
      let saved = 0;
      let deleted = 0;

      for (const item of body?.calificaciones ?? []) {
        const inscId = Number(item.inscripcion_id);
        const idx = calificaciones.findIndex(
          (c) => c.evaluacion_parcial_id === evalId && c.inscripcion_id === inscId,
        );
        if (item.nota_numerica === null || item.nota_numerica === "") {
          if (idx !== -1) {
            calificaciones.splice(idx, 1);
            deleted += 1;
          }
        } else if (idx !== -1) {
          calificaciones[idx].nota_numerica = Number(item.nota_numerica);
          saved += 1;
        } else {
          calificaciones.push({
            id: nextCalId++,
            evaluacion_parcial_id: evalId,
            inscripcion_id: inscId,
            nota_numerica: Number(item.nota_numerica),
            observacion: item.observacion ?? null,
          });
          saved += 1;
        }
      }

      return {
        body: { status: 200, msg: "Calificaciones parciales guardadas.", data: { saved, deleted } },
      };
    },

    "POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar": ({ path, body }) => {
      const { seccionId, materiaId, lapsoId } = parseTarget(path);
      const evals = evaluaciones.filter(
        (e) => e.seccion_id === seccionId && e.materia_id === materiaId && e.lapso_id === lapsoId,
      );
      const suma = evals.reduce((s, e) => s + e.porcentaje, 0);
      if (suma !== 100) {
        return { status: 422, body: { status: 422, msg: "El cuaderno debe sumar 100% para volcar." } };
      }

      const tratarCeros = Boolean(body?.tratar_vacias_como_cero);
      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? [];
      const seccion = secciones.find((s) => s.id === seccionId);
      const materia = seccion?.materias.find((m) => m.id === materiaId);
      const { lapso } = findLapso(lapsoId);
      const now = new Date().toISOString();

      let saved = 0;
      let skipped = 0;

      for (const insc of inscritos) {
        const items = evals.map((ev) => {
          const cal = calificaciones.find(
            (c) => c.evaluacion_parcial_id === ev.id && c.inscripcion_id === insc.inscripcion_id,
          );
          return { porcentaje: ev.porcentaje, nota: cal ? cal.nota_numerica : null };
        });

        const definitiva = definitivaDesdeParciales(items, tratarCeros);
        if (definitiva === null) {
          skipped += 1;
          continue;
        }

        const existing = notas.find(
          (n) =>
            n.inscripcion_id === insc.inscripcion_id &&
            n.materia_id === materiaId &&
            n.lapso_id === lapsoId,
        );

        const nuevoSnap = { nota_numerica: definitiva, nota_literal: null, descripcion: null };
        if (existing) {
          const prevSnap = {
            nota_numerica: existing.nota_numerica,
            nota_literal: existing.nota_literal,
            descripcion: existing.descripcion,
          };
          Object.assign(existing, nuevoSnap, { origen: "cuaderno", updated_at: now });
          historial.unshift({
            id: nextIds.historial(),
            seccion_id: seccionId,
            entidad_tipo: "nota_lapso",
            entidad_id: existing.id,
            inscripcion_id: insc.inscripcion_id,
            materia_id: materiaId,
            lapso_id: lapsoId,
            accion: "volcada_cuaderno",
            valor_anterior: prevSnap,
            valor_nuevo: nuevoSnap,
            motivo: null,
            actor: { id: 1, name: "Administrador" },
            estudiante: findEst(seccionId, insc.inscripcion_id)?.estudiante,
            materia,
            lapso,
            created_at: now,
          });
        } else {
          const nueva = {
            id: nextIds.nota(),
            seccion_id: seccionId,
            inscripcion_id: insc.inscripcion_id,
            materia_id: materiaId,
            lapso_id: lapsoId,
            ...nuevoSnap,
            origen: "cuaderno",
            cargada_por: { id: 1, name: "Administrador" },
            updated_at: now,
          };
          notas.push(nueva);
          historial.unshift({
            id: nextIds.historial(),
            seccion_id: seccionId,
            entidad_tipo: "nota_lapso",
            entidad_id: nueva.id,
            inscripcion_id: insc.inscripcion_id,
            materia_id: materiaId,
            lapso_id: lapsoId,
            accion: "volcada_cuaderno",
            valor_anterior: null,
            valor_nuevo: nuevoSnap,
            motivo: null,
            actor: { id: 1, name: "Administrador" },
            estudiante: findEst(seccionId, insc.inscripcion_id)?.estudiante,
            materia,
            lapso,
            created_at: now,
          });
        }
        saved += 1;
      }

      return {
        body: { status: 200, msg: "Notas del cuaderno volcadas al lapso.", data: { saved, unchanged: 0, skipped } },
      };
    },
  };
}
