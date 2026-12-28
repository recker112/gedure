import { serveAuth } from "../../../test/authBackend";
import { createEstudiantesRoutes } from "./estudiantesRoutes";
import {
  ESTUDIANTES_FIXTURE,
  IMPORTACIONES_FIXTURE,
  IMPORTACION_FILAS_FIXTURE,
  USUARIOS_FIXTURE,
} from "./fixtures";
import { createImportacionesRoutes } from "./importacionesRoutes";
import { createPersonasRoutes } from "./personasRoutes";

export {
  ACTIVIDADES_PAGE_1,
  ACTIVIDADES_PAGE_2,
  ESTUDIANTES_FIXTURE,
  IMPORTACIONES_FIXTURE,
  IMPORTACION_FILAS_FIXTURE,
  PERMISOS_CATALOG,
  ROLES_CATALOG,
  USUARIOS_FIXTURE,
} from "./fixtures";

/**
 * Simula los endpoints del módulo Usuarios + Auth. Usa una copia por llamada
 * para que altas y cambios de estado reflejen su efecto al invalidar caché sin
 * filtrar estado entre tests.
 */
export function serveUsuarios(overrides = {}) {
  const users = USUARIOS_FIXTURE.map((u) => ({
    ...u,
    roles: [...u.roles],
    direct_permissions: [...u.direct_permissions],
  }));
  const estudiantes = ESTUDIANTES_FIXTURE.map((e) => ({
    ...e,
    representantes: e.representantes.map((r) => ({ ...r })),
  }));
  const importaciones = IMPORTACIONES_FIXTURE.map((imp) => ({
    ...imp,
    user: imp.user ? { ...imp.user } : null,
    opciones: imp.opciones ? { ...imp.opciones } : null,
    resumen: imp.resumen ? { ...imp.resumen, avisos: [...(imp.resumen.avisos ?? [])] } : null,
  }));
  const filasPorImportacion = Object.fromEntries(
    Object.entries(IMPORTACION_FILAS_FIXTURE).map(([impId, rows]) => [
      impId,
      rows.map((r) => ({ ...r, datos: { ...r.datos } })),
    ]),
  );

  return serveAuth({
    ...createPersonasRoutes({ users, estudiantes }),
    ...createEstudiantesRoutes({ users, estudiantes }),
    ...createImportacionesRoutes({ importaciones, filasPorImportacion }),
    ...overrides,
  });
}
