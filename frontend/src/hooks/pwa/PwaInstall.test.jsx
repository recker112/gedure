import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { readLocal, writeLocal } from "../../components/utils/storage";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { renderRoute } from "../../test/renderRoute";
import { PWA_DISMISS_KEY, PWA_DISMISS_TTL_MS } from "./pwaInstallContext";

const TIMEOUT = { timeout: 8000 };

function fireBeforeInstallPrompt(outcome = "accepted") {
  const prompt = vi.fn(async () => {});
  const event = new Event("beforeinstallprompt", { cancelable: true });
  event.prompt = prompt;
  event.userChoice = Promise.resolve({ outcome });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

describe("Instalación PWA", () => {
  afterEach(() => {
    cleanup();
    resetAuth();
    vi.restoreAllMocks();
  });

  test("captura beforeinstallprompt, muestra PwaInstallBanner e instala al aceptar", async () => {
    const user = userEvent.setup();
    serveAuth();
    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure");

    expect(await screen.findByText(/Hola,/, {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Instalar aplicación" })).not.toBeInTheDocument();

    const { prompt } = fireBeforeInstallPrompt("accepted");

    expect(await screen.findByRole("region", { name: "Instalar aplicación" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Instalar" }));

    await waitFor(() => {
      expect(prompt).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("region", { name: "Instalar aplicación" })).not.toBeInTheDocument();
    });
  });

  test("descarta el banner por 14 días, reaparece al vencer y sigue disponible en Preferencias", async () => {
    const user = userEvent.setup();
    serveAuth();
    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure");

    await screen.findByText(/Hola,/, {}, TIMEOUT);
    fireBeforeInstallPrompt("dismissed");

    expect(await screen.findByRole("region", { name: "Instalar aplicación" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ahora no" }));

    expect(screen.queryByRole("region", { name: "Instalar aplicación" })).not.toBeInTheDocument();
    expect(readLocal(PWA_DISMISS_KEY, 0)).toBeGreaterThan(0);

    // Al recargar dentro de los 14 días sigue oculto en inicio
    cleanup();
    renderRoute("/gedure");
    await screen.findByText(/Hola,/, {}, TIMEOUT);
    fireBeforeInstallPrompt("accepted");
    expect(screen.queryByRole("region", { name: "Instalar aplicación" })).not.toBeInTheDocument();

    // En Preferencias la instalación sigue accesible incluso con banner descartado
    cleanup();
    renderRoute("/gedure/cuenta?tab=preferencias");
    expect(await screen.findByText("Aplicación (PWA)", {}, TIMEOUT)).toBeInTheDocument();
    fireBeforeInstallPrompt("accepted");
    expect(await screen.findByRole("button", { name: "Instalar aplicación" })).toBeInTheDocument();

    // Al recibir appinstalled cambia a chip Instalada
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(await screen.findByText("Instalada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Instalar aplicación" })).not.toBeInTheDocument();

    // Si el descarte ya venció (> 14 días), vuelve a mostrarse en inicio
    cleanup();
    writeLocal(PWA_DISMISS_KEY, Date.now() - PWA_DISMISS_TTL_MS - 1000);
    renderRoute("/gedure");
    await screen.findByText(/Hola,/, {}, TIMEOUT);
    fireBeforeInstallPrompt("accepted");
    expect(await screen.findByRole("region", { name: "Instalar aplicación" })).toBeInTheDocument();
  });

  test("en iOS fuera de standalone muestra instrucciones y botón Entendido", async () => {
    const origUA = Object.getOwnPropertyDescriptor(navigator, "userAgent");
    Object.defineProperty(navigator, "userAgent", { value: "iPhone", configurable: true });
    const user = userEvent.setup();

    try {
      serveAuth();
      signIn({ is_owner: true, roles: ["owner"] });
      renderRoute("/gedure");

      expect(await screen.findByRole("region", { name: "Instalar aplicación" }, TIMEOUT)).toBeInTheDocument();
      expect(screen.getByText(/Añadir a pantalla de inicio/i)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Entendido" }));
      expect(screen.queryByRole("region", { name: "Instalar aplicación" })).not.toBeInTheDocument();
    } finally {
      if (origUA) Object.defineProperty(navigator, "userAgent", origUA);
    }
  });
});
