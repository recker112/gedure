/**
 * Etiquetas y opciones para campos de dominio de estudiantes y vínculos dentro
 * del módulo Usuarios (espejo de `backend/lang/es/usuarios.php`).
 */

export const NACIONALIDAD_OPTIONS = [
  { value: "V", label: "Venezolana" },
  { value: "E", label: "Extranjera" },
];

export const ESTADO_ESTUDIANTE_OPTIONS = [
  { value: "activo", label: "Activo", color: "success" },
  { value: "retirado", label: "Retirado", color: "default" },
  { value: "egresado", label: "Egresado", color: "info" },
];

export const ESTADO_ESTUDIANTE_BY_VALUE = Object.fromEntries(
  ESTADO_ESTUDIANTE_OPTIONS.map((item) => [item.value, item]),
);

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

export const PARENTESCO_LABELS = Object.fromEntries(PARENTESCO_OPTIONS.map((o) => [o.value, o.label]));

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

const DATE_FORMAT = new Intl.DateTimeFormat("es-VE", { dateStyle: "medium", timeZone: "UTC" });

export function formatDateOnly(iso, empty = "Sin fecha") {
  if (!iso) return empty;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? empty : DATE_FORMAT.format(date);
}

export function fullNameOf(estudiante) {
  return [estudiante?.nombres, estudiante?.apellidos].filter(Boolean).join(" ").trim();
}
