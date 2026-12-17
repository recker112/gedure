import { serveAuth } from "../../../test/authBackend";
import { MATERIAS_FIXTURE, PERIODOS_FIXTURE, PLANES_FIXTURE } from "./fixtures";
import { createPeriodosRoutes } from "./periodosRoutes";
import { createPlanesRoutes } from "./planesRoutes";

export { MATERIAS_FIXTURE, PERIODOS_FIXTURE, PLANES_FIXTURE } from "./fixtures";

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

  return serveAuth({
    ...createPeriodosRoutes({ periodos }),
    ...createPlanesRoutes({ planes, materias }),
    ...overrides,
  });
}
