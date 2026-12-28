export const PRIORIDAD_COMUNICADO_META = {
  normal: { label: "Normal", color: "default" },
  importante: { label: "Importante", color: "warning" },
  urgente: { label: "Urgente", color: "error" },
};

export const ESTADO_COMUNICADO_META = {
  borrador: { label: "Borrador", color: "default" },
  enviando: { label: "Enviando", color: "info" },
  publicado: { label: "Publicado", color: "success" },
  archivado: { label: "Archivado", color: "warning" },
};

export const AUDIENCIA_LABELS = {
  todos: "Todos los usuarios activos",
  roles: "Por roles",
  plan: "Por plan de estudio",
  grado: "Por grado",
  seccion: "Por secciones",
};

export const ROLE_OPTIONS = [
  { value: "representante", label: "Representantes" },
  { value: "profesor", label: "Profesores" },
  { value: "admin", label: "Administración" },
  { value: "owner", label: "Owner" },
];

export const ESTADO_NOTICIA_META = {
  borrador: { label: "Borrador", color: "default" },
  publicada: { label: "Publicada", color: "success" },
  archivada: { label: "Archivada", color: "warning" },
};

export const VISIBILIDAD_NOTICIA_META = {
  publica: { label: "Pública", color: "primary" },
  privada: { label: "Privada", color: "secondary" },
};

export const ORIGEN_SOPORTE_META = {
  panel: { label: "Panel", color: "primary" },
  contacto_web: { label: "Contacto web", color: "secondary" },
};

export const CATEGORIA_SOPORTE_META = {
  error: { label: "Error", color: "error" },
  duda: { label: "Duda", color: "info" },
  sugerencia: { label: "Sugerencia", color: "success" },
  contacto: { label: "Contacto", color: "default" },
};

export const ESTADO_SOPORTE_META = {
  abierto: { label: "Abierto", color: "warning" },
  en_proceso: { label: "En proceso", color: "info" },
  resuelto: { label: "Resuelto", color: "success" },
  cerrado: { label: "Cerrado", color: "default" },
};
