import { serveAuth } from "../../../test/authBackend";
import {
  ESTUDIANTES_ACADEMICO_FIXTURE,
  MATERIAS_FIXTURE,
  PERIODOS_FIXTURE,
  PLANES_FIXTURE,
  PROFESORES_FIXTURE,
  SECCIONES_FIXTURE,
} from "./fixtures";
import { createPeriodosRoutes } from "./periodosRoutes";
import { createPlanesRoutes } from "./planesRoutes";
import { createSeccionesRoutes } from "./seccionesRoutes";

export {
  ESTUDIANTES_ACADEMICO_FIXTURE,
  MATERIAS_FIXTURE,
  PERIODOS_FIXTURE,
  PLANES_FIXTURE,
  PROFESORES_FIXTURE,
  SECCIONES_FIXTURE,
} from "./fixtures";

/**
 * Simula los endpoints del módulo Académico + Auth con copias frescas por test.
 */
export function serveAcademico(overrides = {}) {
  const periodos = PERIODOS_FIXTURE.map((p) => ({
    ...p,
    lapsos: p.lapsos.map((l) => ({ ...l })),
  }));
  const materias = MATERIAS_FIXTURE.map((m) => ({ ...m }));
  const planes = PLANES_FIXTURE.map((p) => ({
    ...p,
    grados: p.grados.map((g) => ({
      ...g,
      pensum: g.pensum.map((pm) => ({ ...pm, materia: pm.materia ? { ...pm.materia } : null })),
    })),
  }));
  const profesores = PROFESORES_FIXTURE.map((u) => ({ ...u }));
  const estudiantes = ESTUDIANTES_ACADEMICO_FIXTURE.map((e) => ({
    ...e,
    inscripcion_actual: e.inscripcion_actual ? { ...e.inscripcion_actual } : null,
  }));
  const secciones = SECCIONES_FIXTURE.map((s) => ({
    ...s,
    periodo_escolar: s.periodo_escolar ? { ...s.periodo_escolar } : null,
    grado: s.grado ? { ...s.grado } : null,
    plan: s.plan ? { ...s.plan } : null,
    docente_guia: s.docente_guia ? { ...s.docente_guia } : null,
    pensum: s.pensum.map((pm) => ({ ...pm, materia: pm.materia ? { ...pm.materia } : null })),
    asignaciones: s.asignaciones.map((a) => ({
      ...a,
      materia: a.materia ? { ...a.materia } : null,
      profesor: a.profesor ? { ...a.profesor } : null,
    })),
    inscripciones: s.inscripciones.map((i) => ({
      ...i,
      estudiante: i.estudiante ? { ...i.estudiante } : null,
      materias_pendientes: i.materias_pendientes.map((mp) => ({ ...mp })),
    })),
  }));

  return serveAuth({
    ...createPeriodosRoutes({ periodos, secciones }),
    ...createPlanesRoutes({ planes, materias }),
    ...createSeccionesRoutes({ periodos, planes, materias, secciones, profesores, estudiantes }),
    ...overrides,
  });
}
