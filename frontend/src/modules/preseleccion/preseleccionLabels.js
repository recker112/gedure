/**
 * Etiquetas y catálogos de Preselección (espejo de los enums del backend).
 */

export const ESTADO_CONVOCATORIA_META = {
  borrador: { label: "Borrador", color: "default" },
  abierta: { label: "Abierta", color: "success" },
  cerrada: { label: "Cerrada", color: "warning" },
};

export const ESTADO_SOLICITUD_META = {
  pendiente: { label: "Pendiente", color: "warning" },
  en_revision: { label: "En revisión", color: "info" },
  citado: { label: "Citado a entrevista", color: "primary" },
  lista_espera: { label: "Lista de espera", color: "secondary" },
  aceptada: { label: "Aceptada", color: "success" },
  rechazada: { label: "Rechazada", color: "error" },
  cancelada: { label: "Cancelada", color: "default" },
};

export const ESTADO_SOLICITUD_OPTIONS = Object.entries(ESTADO_SOLICITUD_META).map(([value, meta]) => ({
  value,
  ...meta,
}));

export const ESTADO_CONVOCATORIA_OPTIONS = Object.entries(ESTADO_CONVOCATORIA_META).map(([value, meta]) => ({
  value,
  ...meta,
}));

export const NACIONALIDAD_OPTIONS = [
  { value: "V", label: "Venezolana" },
  { value: "E", label: "Extranjera" },
];

export const SEXO_OPTIONS = [
  { value: "M", label: "Masculino" },
  { value: "F", label: "Femenino" },
];

export const PARENTESCO_OPTIONS = [
  { value: "madre", label: "Madre" },
  { value: "padre", label: "Padre" },
  { value: "abuelo", label: "Abuelo" },
  { value: "abuela", label: "Abuela" },
  { value: "padrastro", label: "Padrastro" },
  { value: "madrastra", label: "Madrastra" },
  { value: "tio", label: "Tío" },
  { value: "tia", label: "Tía" },
  { value: "hermano", label: "Hermano" },
  { value: "hermana", label: "Hermana" },
  { value: "otro", label: "Otro" },
];

export const LATERALIDAD_OPTIONS = [
  { value: "derecho", label: "Derecho" },
  { value: "zurdo", label: "Zurdo" },
  { value: "ambidiestro", label: "Ambidiestro" },
];

export const SECTOR_OPTIONS = [
  { value: "barrio", label: "Barrio" },
  { value: "caserio", label: "Caserío" },
  { value: "urbanizacion", label: "Urbanización" },
  { value: "zona_residencial", label: "Zona residencial" },
  { value: "otro", label: "Otro" },
];

export const TIPO_VIVIENDA_OPTIONS = [
  { value: "apto", label: "Apartamento" },
  { value: "apto_quinta", label: "Apto-quinta" },
  { value: "casa", label: "Casa" },
  { value: "casa_quinta", label: "Casa-quinta" },
  { value: "quinta", label: "Quinta" },
  { value: "rancho_barrio", label: "Rancho barrio" },
  { value: "refugio", label: "Refugio" },
  { value: "casa_vecindad", label: "Casa de vecindad" },
  { value: "improvisado", label: "Improvisado" },
  { value: "rancho_rural", label: "Rancho rural" },
];

export const ZONA_OPTIONS = [
  { value: "rural", label: "Rural" },
  { value: "urbana", label: "Urbana" },
];

export const CONDICION_VIVIENDA_OPTIONS = [
  { value: "al_cuido", label: "Al cuido" },
  { value: "alquilada", label: "Alquilada" },
  { value: "propia_pagada", label: "Propia pagada" },
  { value: "propia_pagandose", label: "Propia pagándose" },
  { value: "otro", label: "Otro" },
];
