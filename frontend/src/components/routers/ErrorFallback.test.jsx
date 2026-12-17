import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";

import store from "../../store";
import ErrorFallback from "./ErrorFallback";
import { OfflineError } from "../utils/networkError";

const chunkError = () => new TypeError("Failed to fetch dynamically imported module: /assets/Page.js");

const montar = (error) => {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        loader: () => {
          throw error;
        },
        HydrateFallback: () => null,
        element: <div />,
        errorElement: <ErrorFallback />,
      },
    ],
    { initialEntries: ["/"] },
  );
  return render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
};

const stubOnLine = (value) => vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(value);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ErrorFallback", () => {
  test("ChunkLoadError: pantalla de nueva versión; Recargar llama a reload", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    montar(chunkError());

    expect(await screen.findByText("Hay una nueva versión de Gedure")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Recargar" }));
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  test("ChunkLoadError sin conexión: pantalla offline", async () => {
    stubOnLine(false);
    montar(chunkError());

    expect(await screen.findByText("No se pudo conectar con el servidor")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  });

  test("OfflineError: pantalla offline", async () => {
    montar(new OfflineError());
    expect(await screen.findByText("No se pudo conectar con el servidor")).toBeTruthy();
  });

  test("otro error: pantalla genérica con detalle desplegable y copiado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    montar(new Error("boom"));

    expect(await screen.findByText("Error interno en la aplicación")).toBeTruthy();
    expect(screen.getByText("Error: boom")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ver detalles" }));
    expect(screen.getByRole("button", { name: "Ocultar detalles" })).toBeTruthy();
    expect(screen.getByText(/Gedure /)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Copiar para soporte" }));
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Error: Error: boom"));
  });
});
