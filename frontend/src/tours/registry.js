import panelTours from "../core/panel/tours";
import usuariosTours from "../modules/usuarios/tours";
import academicoTours from "../modules/academico/tours";
import notasTours from "../modules/notas/tours";
import documentosTours from "../modules/documentos/tours";
import finanzasTours from "../modules/finanzas/tours";
import comunicacionTours from "../modules/comunicacion/tours";
import preseleccionTours from "../modules/preseleccion/tours";
import misEstudiantesTours from "../modules/mis-estudiantes/tours";
import misFinanzasTours from "../modules/mis-finanzas/tours";

const registro = [
  ...panelTours,
  ...usuariosTours,
  ...academicoTours,
  ...notasTours,
  ...documentosTours,
  ...finanzasTours,
  ...comunicacionTours,
  ...preseleccionTours,
  ...misEstudiantesTours,
  ...misFinanzasTours,
];

/**
 * Valida que el catálogo de guías no tenga claves repetidas ni guías vacías.
 */
export function createTourRegistry(list) {
  const seenKeys = new Set();
  for (const tour of list) {
    if (!tour?.key || typeof tour.key !== "string") {
      throw new Error("Toda guía debe declarar una clave (key) no vacía.");
    }
    if (seenKeys.has(tour.key)) {
      throw new Error(`La guía "${tour.key}" está registrada más de una vez.`);
    }
    if (!Array.isArray(tour.steps) || tour.steps.length === 0) {
      throw new Error(`La guía "${tour.key}" debe tener al menos un paso.`);
    }
    seenKeys.add(tour.key);
  }
  return list;
}

/**
 * Catálogo agregado de guías interactivas de Gedure (cada módulo declara su
 * propio `tours.js`).
 */
export const tourList = createTourRegistry(registro);

const TOUR_MAP = new Map(tourList.map((tour) => [tour.key, tour]));

export const tourByKey = (key) => TOUR_MAP.get(key);
