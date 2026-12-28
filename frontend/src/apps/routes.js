/**
 * Rutas de los módulos HABILITADOS (cada `modules/<m>/routes.js`, importado
 * entero: su `default` es la ruta del panel y su `publicRoutes` opcional las
 * pantallas públicas). Un módulo con `disabled: true` no va aquí.
 *
 * Importar este archivo no descarga pantallas: cada una va en un `lazy`.
 */
import * as usuarios from "../modules/usuarios/routes";
import * as academico from "../modules/academico/routes";
import * as notas from "../modules/notas/routes";
import * as documentos from "../modules/documentos/routes";
import * as finanzas from "../modules/finanzas/routes";
import * as comunicacion from "../modules/comunicacion/routes";
import * as preseleccion from "../modules/preseleccion/routes";
import * as misEstudiantes from "../modules/mis-estudiantes/routes";
import * as misFinanzas from "../modules/mis-finanzas/routes";

const enabled = [
  usuarios,
  academico,
  notas,
  documentos,
  finanzas,
  comunicacion,
  preseleccion,
  misEstudiantes,
  misFinanzas,
];

/**
 * Junta las rutas de una lista de `routes.js` importados como namespace. Se
 * exporta para probarlo con fixtures.
 */
export function collectRoutes(list) {
  return {
    moduleRoutes: list.map((mod) => mod.default),
    publicModuleRoutes: list.flatMap((mod) => mod.publicRoutes ?? []),
  };
}

const collected = collectRoutes(enabled);

/**
 * Rutas del panel, que router/routes.jsx esparce UNA vez como hijas del
 * layout del panel (hermanas de /gedure/no-perm). routes.jsx no se toca al
 * añadir módulos.
 */
export const moduleRoutes = collected.moduleRoutes;

/** Pantallas públicas de los módulos (bajo PublicLayout, sin sesión). */
export const publicModuleRoutes = collected.publicModuleRoutes;
