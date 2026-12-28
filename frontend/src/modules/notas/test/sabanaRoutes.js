import { ESTUDIANTES_POR_SECCION_FIXTURE } from "./fixtures";

/**
 * Rutas simuladas de Sábana digital, exportación Excel, revisiones, materias
 * pendientes y calificación final de Primaria.
 */
export function createSabanaRoutes({
  periodos,
  secciones,
  notas,
  puedeEditar,
}) {
  // Revisiones en memoria: key `${inscripcionId}-${materiaId}-${forma}`
  const revisiones = new Map();
  // Materias pendientes iniciales para Diego Alvarado (inscripcion 1001)
  const pendientes = [
    {
      id: 4001,
      seccion_id: 10,
      inscripcion_id: 1001,
      estado: "pendiente",
      materia: { id: 52, codigo: "FIS1", nombre: "Física", nombre_corto: "Fís" },
      grado_origen: "1.er Año",
      evaluaciones: [],
    },
  ];
  // Calificaciones finales de Primaria por inscripcion_id
  const finalesPrimaria = new Map();
  let nextRevId = 8500;
  let nextEvPendId = 8700;

  const findPeriodo = (periodoId) => periodos.find((p) => p.id === periodoId);

  const calcDef = (l1, l2, l3, r1, r2) => {
    const vals = [l1, l2, l3].filter((v) => v != null);
    const completa = vals.length === 3;
    const raw = completa ? vals.reduce((a, b) => a + b, 0) / 3 : null;
    const prom = raw != null ? Math.floor(raw + 0.5) : null;
    const def = r2 ?? r1 ?? prom;
    return {
      promedio_raw: raw != null ? Math.round(raw * 100) / 100 : null,
      promedio_final: prom,
      definitiva: def,
      aprobada: def != null ? def >= 10 : null,
      con_revision: r1 != null || r2 != null,
    };
  };

  return {
    "GET /notas/secciones/{seccionId}/sabana": ({ path }) => {
      const seccionId = Number.parseInt(path.split("/")[3], 10);
      const seccion = secciones.find((s) => s.id === seccionId);
      if (!seccion) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      const periodo = findPeriodo(seccion.periodo_escolar_id);
      const lapsos = periodo?.lapsos ?? [];
      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? [];
      const esNumerica = seccion.escala === "numerica";

      const estudiantes = inscritos.map((insc) => {
        const celdas = {};
        let aprobadas = 0;
        let reprobadas = 0;
        let sinCompletar = 0;
        const literales = [];

        for (const mat of seccion.materias) {
          const byLap = {};
          for (const lap of lapsos) {
            const n = notas.find(
              (item) =>
                item.inscripcion_id === insc.inscripcion_id &&
                item.materia_id === mat.id &&
                item.lapso_id === lap.id,
            );
            byLap[lap.numero] = esNumerica ? (n?.nota_numerica ?? null) : (n?.nota_literal ?? null);
          }

          if (esNumerica) {
            const r1 = revisiones.get(`${insc.inscripcion_id}-${mat.id}-1`)?.nota_numerica ?? null;
            const r2 = revisiones.get(`${insc.inscripcion_id}-${mat.id}-2`)?.nota_numerica ?? null;
            const calc = calcDef(byLap[1], byLap[2], byLap[3], r1, r2);
            if (calc.aprobada === true) aprobadas += 1;
            else if (calc.aprobada === false) reprobadas += 1;
            else sinCompletar += 1;

            celdas[mat.id] = {
              lapsos: byLap,
              ...calc,
              revision_1: r1,
              revision_2: r2,
            };
          } else {
            for (const lit of Object.values(byLap)) {
              if (lit) literales.push(lit);
            }
            celdas[mat.id] = { lapsos: byLap };
          }
        }

        const pends = pendientes.filter((p) => p.inscripcion_id === insc.inscripcion_id);
        const finalP = finalesPrimaria.get(insc.inscripcion_id) ?? null;

        return {
          ...insc,
          materias: celdas,
          resumen: esNumerica
            ? {
                aprobadas,
                reprobadas,
                sin_completar: sinCompletar,
                materias_pendientes: pends.map((p) => ({
                  id: p.id,
                  estado: p.estado,
                  materia: p.materia.nombre_corto,
                })),
              }
            : {
                literal_sugerido: literales[0] ?? null,
                final_primaria: finalP
                  ? { nota_literal: finalP.nota_literal, apreciacion_final: finalP.apreciacion_final }
                  : null,
              },
        };
      });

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
              docente_guia: { id: 7, name: "Prof. Ana Pérez" },
            },
            periodo_escolar: { id: periodo.id, nombre: periodo.nombre, estado: periodo.estado },
            lapsos,
            materias: seccion.materias,
            estudiantes,
          },
        },
      };
    },

    "GET /notas/secciones/{seccionId}/sabana/exportar": () => ({
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
      body: "PK-FAKE-XLSX",
    }),

    "GET /notas/secciones/{seccionId}/revisiones": ({ path }) => {
      const seccionId = Number.parseInt(path.split("/")[3], 10);
      const seccion = secciones.find((s) => s.id === seccionId);
      if (!seccion) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      const periodo = findPeriodo(seccion.periodo_escolar_id);
      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? [];

      const ests = inscritos.map((insc) => {
        // Exponemos Matemática en revisión para Diego Alvarado (inscripcion 1001)
        const mat = seccion.materias[0];
        const f1 = revisiones.get(`${insc.inscripcion_id}-${mat.id}-1`) ?? null;
        const f2 = revisiones.get(`${insc.inscripcion_id}-${mat.id}-2`) ?? null;
        const revList =
          insc.inscripcion_id === 1001
            ? [
                {
                  materia: mat,
                  lapsos: { 1: 8, 2: 8, 3: 9 },
                  promedio_final: 8,
                  forma_1: f1,
                  forma_2: f2,
                  definitiva: f2?.nota_numerica ?? f1?.nota_numerica ?? 8,
                  aprobada: (f2?.nota_numerica ?? f1?.nota_numerica ?? 8) >= 10,
                },
              ]
            : [];
        const pends = pendientes.filter((p) => p.inscripcion_id === insc.inscripcion_id);

        return revList.length > 0 || pends.length > 0
          ? { ...insc, materias_revision: revList, materias_pendientes: pends }
          : null;
      }).filter(Boolean);

      return {
        body: {
          status: 200,
          data: {
            seccion_id: seccionId,
            periodo_cerrado: periodo?.estado === "cerrado",
            estudiantes: ests,
          },
        },
      };
    },

    "PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision": ({ path, body }) => {
      const parts = path.split("/");
      const inscId = Number.parseInt(parts[3], 10);
      const matId = Number.parseInt(parts[5], 10);
      const forma = Number(body.forma);
      const record = {
        id: nextRevId++,
        forma,
        nota_numerica: Number(body.nota_numerica),
        fecha: body.fecha ?? "2026-12-18",
        observaciones: body.observaciones ?? null,
      };
      revisiones.set(`${inscId}-${matId}-${forma}`, record);

      return {
        body: { status: 200, msg: "Evaluación de revisión guardada.", data: record },
      };
    },

    "POST /notas/materias-pendientes/{id}/evaluaciones": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const mp = pendientes.find((p) => p.id === id);
      if (!mp) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      const nota = Number(body.nota_numerica);
      const momento = Number(body.momento);
      const ev = {
        id: nextEvPendId++,
        momento,
        nota_numerica: nota,
        fecha: body.fecha ?? "2026-12-18",
        observaciones: body.observaciones ?? null,
      };
      mp.evaluaciones.push(ev);
      if (nota >= 10) mp.estado = "aprobada";
      else if (momento === 4) mp.estado = "reprobada";

      return {
        status: 201,
        body: { status: 201, msg: "Momento de materia pendiente registrado.", data: ev },
      };
    },

    "GET /notas/secciones/{seccionId}/final-primaria": ({ path }) => {
      const seccionId = Number.parseInt(path.split("/")[3], 10);
      const seccion = secciones.find((s) => s.id === seccionId);
      if (!seccion) return { status: 404, body: { status: 404, msg: "No encontrada." } };

      const periodo = findPeriodo(seccion.periodo_escolar_id);
      const inscritos = ESTUDIANTES_POR_SECCION_FIXTURE[seccionId] ?? [];

      return {
        body: {
          status: 200,
          data: {
            seccion_id: seccionId,
            periodo_cerrado: periodo?.estado === "cerrado",
            puede_confirmar: Boolean(puedeEditar && periodo?.estado !== "cerrado"),
            estudiantes: inscritos.map((insc) => ({
              ...insc,
              lapsos: { 1: "A", 2: "A", 3: "B" },
              literal_sugerido: "A",
              calificacion_final: finalesPrimaria.get(insc.inscripcion_id) ?? null,
            })),
          },
        },
      };
    },

    "PUT /notas/secciones/{seccionId}/final-primaria": ({ body }) => {
      const now = new Date().toISOString();
      let saved = 0;
      for (const item of body?.calificaciones ?? []) {
        finalesPrimaria.set(Number(item.inscripcion_id), {
          id: 9200 + saved,
          nota_literal: item.nota_literal,
          apreciacion_final: item.apreciacion_final,
          confirmada_at: now,
          confirmada_por: { id: 9, name: "Maestra Carla Ríos" },
        });
        saved += 1;
      }

      return {
        body: { status: 200, msg: "Calificaciones finales de Primaria guardadas.", data: { saved, unchanged: 0 } },
      };
    },
  };
}
