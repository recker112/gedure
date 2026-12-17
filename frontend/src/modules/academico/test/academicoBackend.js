import { serveAuth } from "../../../test/authBackend";
import { PERIODOS_FIXTURE } from "./fixtures";
import { createPeriodosRoutes } from "./periodosRoutes";

export { PERIODOS_FIXTURE } from "./fixtures";

/**
 * Simula los endpoints del módulo Académico + Auth con copias frescas por test.
 */
export function serveAcademico(overrides = {}) {
  const periodos = PERIODOS_FIXTURE.map((p) => ({
    ...p,
    lapsos: p.lapsos.map((l) => ({ ...l })),
  }));

  return serveAuth({
    ...createPeriodosRoutes({ periodos }),
    ...overrides,
  });
}
