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

export const ESTADO_DEUDA_META = {
  pendiente: { label: "Pendiente", color: "warning" },
  parcial: { label: "Parcial", color: "info" },
  pagada: { label: "Pagada", color: "success" },
  exonerada: { label: "Exonerada", color: "default" },
  anulada: { label: "Anulada", color: "error" },
};

export const ORIGEN_ABONO_LABELS = {
  monedero: "Monedero",
  taquilla: "Taquilla",
  pago_verificado: "Pago verificado",
};

export const ESTADO_LOTE_META = {
  pendiente: { label: "En cola", color: "info" },
  procesando: { label: "Procesando", color: "info" },
  completado: { label: "Completado", color: "success" },
  fallido: { label: "Fallido", color: "error" },
};

export const ORIGEN_LOTE_LABELS = {
  manual: "Manual",
  automatico: "Automático",
};

export const ALCANCE_LOTE_LABELS = {
  periodo: "Todo el periodo",
  plan: "Plan de estudio",
  grado: "Grado",
  seccion: "Sección",
};

export const TIPO_MOVIMIENTO_LABELS = {
  credito_manual: "Crédito manual",
  debito_manual: "Débito manual",
  pago_verificado: "Pago verificado",
  pago_deuda: "Pago de deuda",
  reverso_pago_deuda: "Reverso de deuda",
  transferencia_entrada: "Transferencia recibida",
  transferencia_salida: "Transferencia enviada",
};

export const DIRECCION_MOVIMIENTO_META = {
  credito: { label: "Crédito", color: "success", sign: "+" },
  debito: { label: "Débito", color: "error", sign: "-" },
};

export const ESTADO_MOROSIDAD_META = {
  retenida: { label: "Retenida", color: "error" },
  exenta: { label: "Exenta", color: "info" },
  al_dia: { label: "Sin bloqueo", color: "default" },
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

/** Convierte `"YYYY-MM"` a `"Octubre 2026"` usando `MESES_OPTIONS`. */
export function formatMesCorrespondiente(ym) {
  if (typeof ym !== "string") return "—";
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return "—";
  const mes = MESES_OPTIONS.find((m) => m.value === Number(match[2]));
  if (!mes) return "—";
  return `${mes.full} ${match[1]}`;
}
