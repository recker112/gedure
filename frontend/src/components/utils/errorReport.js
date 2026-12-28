/**
 * React Router
 */
import { isRouteErrorResponse } from "react-router-dom";

/**
 * Version
 */
import { gedureV } from "../../version";

/**
 * Tope del detalle técnico. El `data` de una Response de loader puede traer el
 * payload entero de la API; sin cota, el reporte deja de ser pegable y el
 * Paper se convierte en un volcado.
 */
export const MAX_BODY_LENGTH = 2000;

export function truncate(text) {
  if (!text || text.length <= MAX_BODY_LENGTH) return text ?? "";

  return `${text.slice(0, MAX_BODY_LENGTH)}\n[...] (${
    text.length - MAX_BODY_LENGTH
  } caracteres omitidos)`;
}

/**
 * Describe la ruta sin arrastrar los valores de la query. Las claves bastan
 * para ubicar el fallo ("iba con returnTo puesto") y así ningún parámetro
 * futuro —un token de recuperación, por ejemplo— acaba en el portapapeles
 * del usuario y de ahí en un chat de soporte.
 */
export function describeLocation() {
  const keys = [...new URLSearchParams(window.location.search).keys()];

  return keys.length
    ? `${window.location.pathname}?[${keys.join(", ")}]`
    : window.location.pathname;
}

/**
 * Normaliza lo que sea que haya tirado el router —una Response del loader, un
 * Error de render, o un throw suelto de cualquier tipo— a un par de strings
 * legibles: un título corto y el cuerpo con el detalle técnico.
 */
export function describeError(error) {
  if (isRouteErrorResponse(error)) {
    const data =
      typeof error.data === "string"
        ? error.data
        : JSON.stringify(error.data, null, 2);

    return {
      title: `${error.status} ${error.statusText}`.trim(),
      body: truncate(data),
    };
  }

  if (error instanceof Error) {
    return {
      title: `${error.name}: ${error.message}`,
      body: truncate(error.stack),
    };
  }

  if (typeof error === "string") {
    return { title: error, body: "" };
  }

  try {
    return {
      title: "Error desconocido",
      body: truncate(JSON.stringify(error, null, 2)),
    };
  } catch {
    return { title: "Error desconocido", body: truncate(String(error)) };
  }
}

/**
 * Arma el texto que el usuario copia y le pasa a soporte. Además del error
 * lleva el contexto mínimo para ubicarlo: versión del build, ruta y momento.
 */
export function buildReport({ title, body }, occurredAt) {
  return [
    `Gedure ${gedureV}`,
    `Fecha: ${occurredAt}`,
    `Ruta: ${describeLocation()}`,
    `Navegador: ${navigator.userAgent}`,
    "",
    `Error: ${title}`,
    body,
  ]
    .join("\n")
    .trim();
}
