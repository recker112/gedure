/**
 * Etiquetas y metadatos de estado del módulo Académico (Fase 2).
 */

export const ESTADO_PERIODO_META = {
  borrador: { label: "Borrador", color: "default" },
  activo: { label: "Activo", color: "success" },
  cerrado: { label: "Cerrado", color: "info" },
};

export const ESTADO_LAPSO_META = {
  pendiente: { label: "Pendiente", color: "default" },
  activo: { label: "Activo", color: "success" },
  cerrado: { label: "Cerrado", color: "info" },
};

export const NIVEL_EDUCATIVO_META = {
  primaria: { label: "Primaria", color: "info" },
  media_tecnica: { label: "Media Técnica", color: "primary" },
};

export const ESCALA_EVALUACION_META = {
  literal: { label: "Literal (A–E)" },
  numerica: { label: "Numérica (1–20)" },
};

export const ESTADO_INSCRIPCION_META = {
  activa: { label: "Activa", color: "success" },
  promovida: { label: "Promovida", color: "info" },
  repitiente: { label: "Repitiente", color: "warning" },
  egresada: { label: "Egresada", color: "primary" },
  retirada: { label: "Retirada", color: "error" },
};

export const ESTADO_PENDIENTE_META = {
  pendiente: { label: "Pendiente", color: "warning" },
  aprobada: { label: "Aprobada", color: "success" },
  reprobada: { label: "Reprobada", color: "error" },
};

/**
 * Etiqueta legible de una sección completa (ej. `3.er Año A · Telemática`).
 */
export function formatSeccionTitulo(seccion) {
  if (!seccion) return "";
  const grado = seccion.grado?.nombre ?? "";
  const letra = seccion.letra ?? "";
  const base = [grado, letra].filter(Boolean).join(" ");
  const plan = seccion.plan?.nombre;
  return plan ? `${base} · ${plan}` : base;
}

/**
 * Etiqueta compacta para `inscripcion_actual` en fichas/listas de estudiantes
 * (ej. `3.er Año A · Telemática`).
 */
export function formatInscripcionActual(inscripcion) {
  if (!inscripcion) return "";
  const base = [inscripcion.grado, inscripcion.letra].filter(Boolean).join(" ");
  return inscripcion.plan ? `${base} · ${inscripcion.plan}` : base;
}
