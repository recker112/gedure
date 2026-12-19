/**
 * Etiquetas y formateadores del módulo Finanzas (Fase 5).
 */

export const MONEDA_LABELS = {
  USD: "Dólar (USD)",
  VES: "Bolívar (VES)",
};

export const TIPO_CONCEPTO_LABELS = {
  mensualidad: "Mensualidad",
  inscripcion: "Inscripción",
  otro: "Otro",
};

export const ALCANCE_BLOQUEO_LABELS = {
  estudiante: "Por estudiante (solo el alumno con mora)",
  representante: "Por representante (bloquea a todos sus hijos)",
};

export const ORIGEN_TASA_LABELS = {
  bcv_auto: "BCV / Automática",
  manual: "Manual",
};

export const MESES_OPTIONS = [
  { value: 1, label: "Ene", full: "Enero" },
  { value: 2, label: "Feb", full: "Febrero" },
  { value: 3, label: "Mar", full: "Marzo" },
  { value: 4, label: "Abr", full: "Abril" },
  { value: 5, label: "May", full: "Mayo" },
  { value: 6, label: "Jun", full: "Junio" },
  { value: 7, label: "Jul", full: "Julio" },
  { value: 8, label: "Ago", full: "Agosto" },
  { value: 9, label: "Sep", full: "Septiembre" },
  { value: 10, label: "Oct", full: "Octubre" },
  { value: 11, label: "Nov", full: "Noviembre" },
  { value: 12, label: "Dic", full: "Diciembre" },
];

export const NIVEL_EDUCATIVO_LABELS = {
  primaria: "Primaria",
  media_tecnica: "Media Técnica",
};

/** Formatea una cadena decimal exacta según su moneda (`USD` → `$25.50`, `VES` → `Bs. 500.00`). */
export function formatMonto(decimal, moneda = "USD") {
  const valor = decimal ?? "0.00";
  return moneda === "VES" ? `Bs. ${valor}` : `$${valor}`;
}

/** Formatea una tasa decimal (`54.3215` → `Bs. 54.3215 / USD`). */
export function formatTasa(decimal) {
  return decimal ? `Bs. ${decimal} / USD` : "Sin tasa registrada";
}
