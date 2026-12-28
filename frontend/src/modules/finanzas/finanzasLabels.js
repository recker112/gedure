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

export const FORMATO_ESTADO_CUENTA_LABELS = {
  bdv: "Banco de Venezuela — BDV (.pdf / .xlsx / .csv)",
  bicentenario: "Banco Bicentenario (.xlsx / .csv / .xls)",
  generico_csv: "Plantilla genérica (.csv)",
  generico_xlsx: "Plantilla genérica (.xlsx)",
};

export const TIPO_CUENTA_LABELS = {
  corriente: "Corriente",
  ahorro: "Ahorro",
};

export const METODO_PAGO_LABELS = {
  pago_movil: "Pago Móvil",
  transferencia: "Transferencia",
};

export const ESTADO_PAGO_META = {
  pendiente: { label: "Pendiente", color: "warning" },
  en_revision: { label: "En revisión", color: "info" },
  verificado: { label: "Verificado", color: "success" },
  rechazado: { label: "Rechazado", color: "error" },
  cancelado: { label: "Cancelado", color: "default" },
};

export const TIPO_VERIFICACION_LABELS = {
  automatica: "Automática",
  manual: "Manual",
};

export const ESTADO_CONCILIACION_META = {
  pendiente: { label: "En cola", color: "info" },
  procesando: { label: "Procesando", color: "info" },
  completado: { label: "Completada", color: "success" },
  fallido: { label: "Fallida", color: "error" },
};

export const ESTADO_MOVIMIENTO_BANCARIO_META = {
  disponible: { label: "Disponible", color: "info" },
  conciliado: { label: "Conciliado", color: "success" },
  ignorado: { label: "Ignorado", color: "default" },
};

export const BANCOS_VE_OPTIONS = [
  { codigo: "0102", nombre: "Banco de Venezuela" },
  { codigo: "0104", nombre: "Venezolano de Crédito" },
  { codigo: "0105", nombre: "Banco Mercantil" },
  { codigo: "0108", nombre: "BBVA Provincial" },
  { codigo: "0114", nombre: "Bancaribe" },
  { codigo: "0115", nombre: "Banco Exterior" },
  { codigo: "0128", nombre: "Banco Caroní" },
  { codigo: "0134", nombre: "Banesco" },
  { codigo: "0137", nombre: "Sofitasa" },
  { codigo: "0138", nombre: "Banco Plaza" },
  { codigo: "0151", nombre: "BFC Banco Fondo Común" },
  { codigo: "0156", nombre: "100% Banco" },
  { codigo: "0157", nombre: "DelSur" },
  { codigo: "0163", nombre: "Banco del Tesoro" },
  { codigo: "0166", nombre: "Banco Agrícola de Venezuela" },
  { codigo: "0168", nombre: "Bancrecer" },
  { codigo: "0169", nombre: "R4 Banco Microfinanciero" },
  { codigo: "0171", nombre: "Banco Activo" },
  { codigo: "0172", nombre: "Bancamiga" },
  { codigo: "0174", nombre: "Banplus" },
  { codigo: "0175", nombre: "Banco Bicentenario del Pueblo (BDT)" },
  { codigo: "0177", nombre: "Banfanb" },
  { codigo: "0178", nombre: "N58 Banco Digital" },
  { codigo: "0191", nombre: "Banco Nacional de Crédito (BNC)" },
];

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
