import { createContext } from "react";

/** Clave de `localStorage` (con prefijo `gd.`) para el descarte temporal del banner. */
export const PWA_DISMISS_KEY = "pwa.installDismissedAt";

/** Plazo de ocultación del banner tras pulsar «Ahora no» o «Entendido» (14 días). */
export const PWA_DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export const DEFAULT_PWA_CONTEXT = {
  isInstalled: false,
  canPrompt: false,
  isIosInstallable: false,
  dismissed: false,
  installing: false,
  promptInstall: async () => false,
  dismiss: () => {},
};

export const PwaInstallContext = createContext(DEFAULT_PWA_CONTEXT);
