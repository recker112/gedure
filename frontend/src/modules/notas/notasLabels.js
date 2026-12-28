/**
 * Etiquetas, constantes y formateadores del módulo de Notas (Fase 3).
 */

export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 20;
export const NOTA_MINIMA_APROBATORIA = 10;

export const NOTA_LITERAL_OPTIONS = [
  { value: "A", label: "A · Sobresaliente", short: "Sobresaliente", color: "success" },
  { value: "B", label: "B · Distinguido", short: "Distinguido", color: "info" },
  { value: "C", label: "C · Bueno", short: "Bueno", color: "primary" },
  { value: "D", label: "D · En proceso", short: "En proceso", color: "warning" },
  { value: "E", label: "E · Requiere apoyo", short: "Requiere apoyo", color: "error" },
];

export const NOTA_LITERAL_META = Object.fromEntries(
  NOTA_LITERAL_OPTIONS.map((opt) => [opt.value, opt]),
);

export const ORIGEN_NOTA_META = {
  directa: { label: "Directa", color: "default" },
  cuaderno: { label: "Cuaderno", color: "info" },
  correccion: { label: "Corrección", color: "warning" },
};

export const ACCION_HISTORIAL_META = {
  creada: { label: "Cargada", color: "success" },
  actualizada: { label: "Actualizada", color: "info" },
  volcada_cuaderno: { label: "Volcada desde cuaderno", color: "primary" },
  corregida: { label: "Corregida post-cierre", color: "warning" },
  revision: { label: "Revisión", color: "secondary" },
  pendiente: { label: "Materia pendiente", color: "secondary" },
  final_primaria: { label: "Final Primaria", color: "primary" },
};

/**
 * Formatea el nombre completo de un estudiante en orden alfabético (`Apellidos, Nombres`).
 */
export function formatNombreEstudiante(est) {
  if (!est) return "";
  return [est.apellidos, est.nombres].filter(Boolean).join(", ");
}

/**
 * Formatea una cédula con su nacionalidad (`V-12345678`).
 */
export function formatCedula(est) {
  if (!est?.cedula) return "";
  return est.nacionalidad ? `${est.nacionalidad}-${est.cedula}` : est.cedula;
}

/**
 * Resume un snapshot JSON (`valor_anterior` / `valor_nuevo`) de `notas_historial`
 * en un texto legible para la bitácora.
 */
export function formatValorHistorial(valor) {
  if (!valor || typeof valor !== "object") return "Sin calificación";

  if (valor.nota_numerica !== undefined && valor.nota_numerica !== null) {
    const base = `${String(valor.nota_numerica).padStart(2, "0")} pts`;
    if (valor.forma) return `Forma ${valor.forma}: ${base}`;
    if (valor.momento) return `Momento ${valor.momento}: ${base}`;
    return base;
  }

  if (valor.nota_literal) {
    const desc = valor.descripcion || valor.apreciacion_final;
    if (desc) {
      const recortada = desc.length > 90 ? `${desc.slice(0, 90)}…` : desc;
      return `Literal ${valor.nota_literal} — ${recortada}`;
    }
    return `Literal ${valor.nota_literal}`;
  }

  return "Sin calificación";
}

/**
 * Determina el mensaje y severidad del banner de estado del lapso seleccionado.
 */
export function estadoCargaBanner(periodo, lapso) {
  if (!periodo) return null;
  if (periodo.estado === "cerrado") {
    return {
      severity: "info",
      text: `El periodo ${periodo.nombre} está cerrado. Las calificaciones se muestran en solo lectura.`,
    };
  }
  if (!lapso) {
    return {
      severity: "info",
      text: "Este periodo aún no tiene lapsos configurados.",
    };
  }
  if (lapso.estado === "activo" && lapso.carga_abierta) {
    return {
      severity: "success",
      text: `Carga abierta para ${lapso.nombre}. Puedes registrar y actualizar las calificaciones del lapso.`,
    };
  }
  if (lapso.estado === "activo" && !lapso.carga_abierta) {
    return {
      severity: "warning",
      text: `Carga cerrada para ${lapso.nombre}. El lapso está activo, pero dirección aún no ha habilitado la carga.`,
    };
  }
  if (lapso.estado === "cerrado") {
    return {
      severity: "info",
      text: `${lapso.nombre} está cerrado. Las notas están en solo lectura.`,
    };
  }
  return {
    severity: "info",
    text: `${lapso.nombre} está pendiente de activación.`,
  };
}
