/**
 * Única entrada a dayjs: locale español y `customParseFormat` registrados una
 * sola vez. Todo el código (helpers y pickers de `@mui/x-date-pickers`) importa
 * dayjs desde aquí, nunca de `"dayjs"` directamente.
 *
 * dayjs se usa para los pickers y parseo estricto de fechas; para mostrar
 * fechas y horas en pantalla se mantiene `Intl` (`components/utils/dates.js`).
 */
import dayjs from "dayjs";
import "dayjs/locale/es";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);
dayjs.locale("es");

/** Formato de las fechas sin hora ni zona que viajan en formularios y API. */
export const ISO_DATE = "YYYY-MM-DD";

/** Formato de mes y año que viaja en formularios y API. */
export const ISO_MONTH = "YYYY-MM";

/**
 * Valor de formulario de una fecha escrita a medias o inexistente (lo emite
 * `DateInput`): no es `"YYYY-MM-DD"`, así que cualquier validación la rechaza.
 */
export const INVALID_DATE = "invalid-date";

/** dayjs de una `"YYYY-MM-DD"` en modo estricto (rechaza 1990-02-30); `null` si no es válida. */
export function parseIsoDate(value) {
  if (typeof value !== "string" || !value) return null;
  const date = dayjs(value, ISO_DATE, true);
  return date.isValid() ? date : null;
}

/** dayjs de una `"YYYY-MM"` en modo estricto; `null` si no es válida. */
export function parseIsoMonth(value) {
  if (typeof value !== "string" || !value) return null;
  const date = dayjs(value, ISO_MONTH, true);
  return date.isValid() ? date : null;
}

export default dayjs;
