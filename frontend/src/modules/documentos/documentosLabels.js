/**
 * Etiquetas legibles en español del módulo Documentos (estados de boleta y lote,
 * cortes por lapso, tipos de documento oficial y ámbitos de plantilla).
 */

export const ESTADO_BOLETA_META = {
  sin_generar: { label: "Sin generar", color: "default" },
  borrador: { label: "Borrador", color: "warning" },
  publicada: { label: "Publicada", color: "success" },
};

export const ESTADO_LOTE_META = {
  pendiente: { label: "En cola", color: "default" },
  procesando: { label: "Generando", color: "info" },
  completado: { label: "Completado", color: "success" },
  fallido: { label: "Con errores", color: "error" },
};

export const LAPSO_HASTA_LABELS = {
  1: "1.º lapso",
  2: "2.º lapso",
  3: "3.º lapso · Final",
};

export const TIPO_DOCUMENTO_LABELS = {
  resumen_final: "Resumen Final de Evaluación",
  notas_certificadas: "Notas Certificadas",
  constancia_estudios: "Constancia de Estudios",
};

export const AMBITO_PLANTILLA_LABELS = {
  media_tecnica: "Media Técnica",
  primaria: "Primaria",
  general: "General",
};
