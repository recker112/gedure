import { gedureV } from "../../version";
import { notify } from "../notify/notify";
import { isNewerDeployed } from "./appVersion";

/**
 * Avisa de que hay una versión nueva desplegada una sola vez por carga de la
 * página (el toast es persistente y desaparece al recargar). Lo comparten la
 * cabecera `X-App-Version` y el evento `vite:preloadError` para no duplicarse.
 */
let announced = false;

export function announceIfNewer(serverVersion, clientVersion = gedureV) {
  if (announced || !isNewerDeployed(serverVersion, clientVersion)) return false;

  announced = true;
  notify.newVersion();
  return true;
}

/** Fuerza el aviso (p. ej. `vite:preloadError`, donde no hay versión que comparar). */
export function announceNewVersion() {
  if (announced) return false;

  announced = true;
  notify.newVersion();
  return true;
}

/** Solo para tests. */
export const resetVersionNotice = () => {
  announced = false;
};
