/**
 * Comparación de la versión desplegada (cabecera `X-App-Version` del backend,
 * p. ej. `v5.1.0`) con la del bundle que corre en el navegador (`gedureV`).
 */

/** Parámetro temporal añadido al recargar para evitar servir un HTML en caché. */
export const RELOAD_QUERY_PARAM = "__gd_reload";

/** Quita espacios y la `v` inicial: `" v5.1.0 "` -> `"5.1.0"`. */
export const normalizeVersion = (version) =>
  typeof version === "string" ? version.trim().replace(/^v/i, "") : "";

/**
 * `true` si el servidor tiene una versión distinta de la del cliente. Se
 * ignora (`false`) si alguna está vacía o es `DEV` (build local sin versión).
 */
export function isNewerDeployed(server, client) {
  const s = normalizeVersion(server);
  const c = normalizeVersion(client);

  if (!s || !c) return false;
  if (s.toUpperCase() === "DEV" || c.toUpperCase() === "DEV") return false;

  return s !== c;
}

/** Construye la URL actual con un parámetro temporal para saltar cachés. */
export function cacheBustedPageUrl(location, nonce) {
  const url = new URL(location.href);
  url.searchParams.set(RELOAD_QUERY_PARAM, String(nonce));
  return url.href;
}
