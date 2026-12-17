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
