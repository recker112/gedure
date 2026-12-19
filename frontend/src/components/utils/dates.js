/**
 * Utilidades compartidas de formato de fechas en español (Venezuela).
 *
 * Las fechas puras de calendario (`YYYY-MM-DD`, sin hora) se formatean en UTC
 * para que nunca se desplacen un día atrás en zonas horarias negativas como
 * `America/Caracas` (UTC-4). Los `timestamps` ISO con hora sí se formatean en
 * la zona horaria local del navegador. También expone `todayIsoDate` (el «hoy»
 * local en `YYYY-MM-DD`) para valores por defecto y validaciones de formularios.
 */

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const calendarDateFmt = new Intl.DateTimeFormat("es-VE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const longDateFmt = new Intl.DateTimeFormat("es-VE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const localDateFmt = new Intl.DateTimeFormat("es-VE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFmt = new Intl.DateTimeFormat("es-VE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Formatea una fecha `YYYY-MM-DD` o ISO como "16 dic 2026".
 * Sin desfase de día para cadenas `YYYY-MM-DD`.
 */
export function formatDate(value, fallback = "—") {
  if (!value) return fallback;

  if (typeof value === "string") {
    const match = DATE_ONLY_RE.exec(value.trim());
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const utc = new Date(Date.UTC(year, month - 1, day));
      if (Number.isNaN(utc.getTime())) return fallback;
      return calendarDateFmt.format(utc);
    }
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return localDateFmt.format(date);
}

/** Formatea un timestamp ISO como "16 dic 2026, 21:15", o `fallback` si viene vacío. */
export function formatDateTime(iso, fallback = "—") {
  if (!iso) return fallback;
  const date = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateTimeFmt.format(date);
}

/** Formatea un rango de fechas calendario como "15 sep 2026 – 15 jul 2027". */
export function formatDateRange(start, end, fallback = "—") {
  if (!start && !end) return fallback;
  const left = formatDate(start, "");
  const right = formatDate(end, "");
  if (!left && !right) return fallback;
  if (!right) return left;
  if (!left) return right;
  return `${left} – ${right}`;
}

/** `Date` UTC de una cadena `YYYY-MM-DD`; `null` si no es una fecha de calendario válida. */
function toCalendarDate(value) {
  if (typeof value !== "string") return null;
  const match = DATE_ONLY_RE.exec(value.trim());
  if (!match) return null;
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(utc.getTime()) ? null : utc;
}

/** Formatea una fecha `YYYY-MM-DD` con el mes completo: "18 de diciembre de 2026". */
export function formatDateLong(value, fallback = "—") {
  if (!value) return fallback;
  const date = toCalendarDate(value) ?? (value instanceof Date ? value : new Date(value));
  if (Number.isNaN(date.getTime())) return fallback;
  return longDateFmt.format(date);
}

/** Fecha de hoy (zona local del navegador) en `YYYY-MM-DD`, para valores por defecto y validaciones de formularios. */
export function todayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
