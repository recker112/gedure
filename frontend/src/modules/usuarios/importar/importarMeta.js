/**
 * Metadatos y etiquetas del asistente de importación masiva
 * (`modules/usuarios/importar/`).
 */

export const TIPO_IMPORTACION_OPTIONS = [
  {
    value: "representantes_estudiantes",
    label: "Representantes y estudiantes",
    description:
      "Crea o actualiza estudiantes, cuentas de representantes y sus vínculos en una sola subida (una fila por vínculo).",
    obligatorias: [
      "estudiante_cedula",
      "estudiante_nombres",
      "estudiante_apellidos",
      "estudiante_fecha_nacimiento",
      "estudiante_sexo",
      "representante_cedula",
      "representante_nombre",
      "representante_correo",
      "parentesco",
    ],
  },
  {
    value: "personal",
    label: "Personal",
    description: "Crea o actualiza cuentas de profesores o representantes a partir de su cédula y correo.",
    obligatorias: ["cedula", "nombre", "correo", "rol"],
  },
];

export const TIPO_BY_VALUE = Object.fromEntries(TIPO_IMPORTACION_OPTIONS.map((t) => [t.value, t]));

export const ESTADO_IMPORTACION_META = {
  validando: { label: "Validando", color: "info" },
  validada: { label: "Lista para confirmar", color: "warning" },
  aplicando: { label: "Aplicando", color: "info" },
  completada: { label: "Completada", color: "success" },
  fallida: { label: "Fallida", color: "error" },
  descartada: { label: "Descartada", color: "default" },
};

export const ESTADO_FILA_META = {
  valida: { label: "Válida", color: "success" },
  error: { label: "Con error", color: "error" },
  aplicada: { label: "Aplicada", color: "success" },
  fallida: { label: "Fallida", color: "error" },
  omitida: { label: "Omitida", color: "default" },
};

export const isEstadoEnProceso = (estado) => estado === "validando" || estado === "aplicando";

export function formatImportDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-VE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRowSummary(tipo, datos = {}) {
  if (tipo === "personal") {
    const partes = [datos.cedula, datos.nombre, datos.correo, datos.rol].filter(Boolean);
    return partes.length > 0 ? partes.join(" · ") : "Fila sin datos";
  }

  const estNombre = [datos.estudiante_nombres, datos.estudiante_apellidos].filter(Boolean).join(" ");
  const est = [datos.estudiante_cedula, estNombre].filter(Boolean).join(" ");
  const rep = [datos.representante_cedula, datos.representante_nombre, datos.representante_correo]
    .filter(Boolean)
    .join(" · ");

  return [est && `Est: ${est}`, rep && `Rep: ${rep}`].filter(Boolean).join(" — ") || "Fila sin datos";
}

export function flattenRowErrors(errores) {
  if (!errores || typeof errores !== "object") return [];
  return Object.entries(errores).flatMap(([campo, mensajes]) =>
    (Array.isArray(mensajes) ? mensajes : [mensajes]).map((msg) => ({ campo, msg })),
  );
}
