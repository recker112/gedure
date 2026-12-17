/**
 * Etiquetas legibles para los campos de dominio de estudiantes y vínculos
 * (espejo de `backend/lang/es/usuarios.php`).
 */

export const NACIONALIDAD_LABELS = {
  V: "Venezolana",
  E: "Extranjera",
};

export const SEXO_LABELS = {
  F: "Femenino",
  M: "Masculino",
};

export const ESTADO_ESTUDIANTE_CONFIG = {
  activo: { label: "Activo", color: "success" },
  retirado: { label: "Retirado", color: "default" },
  egresado: { label: "Egresado", color: "info" },
};

export const PARENTESCO_LABELS = {
  madre: "Madre",
  padre: "Padre",
  abuelo: "Abuelo",
  abuela: "Abuela",
  padrastro: "Padrastro",
  madrastra: "Madrastra",
  tio: "Tío",
  tia: "Tía",
  hermano: "Hermano",
  hermana: "Hermana",
  otro: "Otro",
};

export const LATERALIDAD_LABELS = {
  derecho: "Derecho",
  zurdo: "Zurdo",
  ambidiestro: "Ambidiestro",
};

export const SECTOR_LABELS = {
  barrio: "Barrio",
  caserio: "Caserío",
  urbanizacion: "Urbanización",
  zona_residencial: "Zona residencial",
  otro: "Otro",
};

export const TIPO_VIVIENDA_LABELS = {
  apto: "Apartamento",
  apto_quinta: "Apto-quinta",
  casa: "Casa",
  casa_quinta: "Casa-quinta",
  quinta: "Quinta",
  rancho_barrio: "Rancho barrio",
  refugio: "Refugio",
  casa_vecindad: "Casa de vecindad",
  improvisado: "Improvisado",
  rancho_rural: "Rancho rural",
};

export const ZONA_LABELS = {
  rural: "Rural",
  urbana: "Urbana",
};

export const CONDICION_VIVIENDA_LABELS = {
  al_cuido: "Al cuido",
  alquilada: "Alquilada",
  propia_pagada: "Propia pagada",
  propia_pagandose: "Propia pagándose",
  otro: "Otro",
};

const DATE_FORMAT = new Intl.DateTimeFormat("es-VE", { dateStyle: "medium", timeZone: "UTC" });

/** Formatea una fecha `YYYY-MM-DD` sin desfase horario. */
export function formatDateOnly(iso, empty = "No registrada") {
  if (!iso) return empty;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? empty : DATE_FORMAT.format(date);
}

export function formatBoolean(value) {
  if (value === true) return "Sí";
  if (value === false) return "No";
  return null;
}

export function fullNameOf(estudiante) {
  return [estudiante?.nombres, estudiante?.apellidos].filter(Boolean).join(" ").trim();
}
