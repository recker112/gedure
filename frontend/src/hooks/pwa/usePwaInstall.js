import { useContext } from "react";
import { PwaInstallContext } from "./pwaInstallContext";

/**
 * Acceso al estado y acciones de instalación PWA.
 * Seguro fuera de `AppProviders` (devuelve el valor por defecto).
 */
export function usePwaInstall() {
  return useContext(PwaInstallContext);
}
