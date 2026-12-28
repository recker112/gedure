/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import { readLocal, writeLocal } from "../../components/utils/storage";
import { isIos, isStandaloneMode } from "../../sw/pushClient";
import {
  PWA_DISMISS_KEY,
  PWA_DISMISS_TTL_MS,
  PwaInstallContext,
} from "./pwaInstallContext";

const isDismissActive = (timestamp) => {
  const value = Number(timestamp) || 0;
  return value > 0 && Date.now() - value < PWA_DISMISS_TTL_MS;
};

/**
 * Proveedor global del estado de instalación PWA:
 * - Captura `beforeinstallprompt` desde la carga inicial.
 * - Detecta `appinstalled` y cambios a `display-mode: standalone`.
 * - Gestiona descarte temporal de 14 días (`gd.pwa.installDismissedAt`).
 */
export default function PwaInstallProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => isStandaloneMode());
  const [dismissed, setDismissed] = useState(() => isDismissActive(readLocal(PWA_DISMISS_KEY, 0)));
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    let mediaQuery = null;
    const handleDisplayChange = (event) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    if (typeof window.matchMedia === "function") {
      mediaQuery = window.matchMedia("(display-mode: standalone)");
      mediaQuery.addEventListener?.("change", handleDisplayChange);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery?.removeEventListener?.("change", handleDisplayChange);
    };
  }, []);

  const canPrompt = Boolean(deferredPrompt) && !isInstalled;
  const isIosInstallable = isIos() && !isInstalled && !canPrompt;

  const promptInstall = async () => {
    if (!deferredPrompt || installing) return false;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice?.outcome === "accepted") {
        setIsInstalled(true);
        notify.success("Gedure se instaló en este dispositivo.");
        return true;
      }
      return false;
    } catch {
      setDeferredPrompt(null);
      return false;
    } finally {
      setInstalling(false);
    }
  };

  const dismiss = () => {
    writeLocal(PWA_DISMISS_KEY, Date.now());
    setDismissed(true);
  };

  return (
    <PwaInstallContext.Provider
      value={{
        isInstalled,
        canPrompt,
        isIosInstallable,
        dismissed,
        installing,
        promptInstall,
        dismiss,
      }}
    >
      {children}
    </PwaInstallContext.Provider>
  );
}
