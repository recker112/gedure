import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveDocumentos } from "../test/documentosBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_PLANTEL = {
  permissions: { "documentos.plantel.update": true },
  roles: ["admin"],
};

describe("PlantelPage (/gedure/documentos/plantel)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permiso documentos.plantel.update redirige a /gedure/no-perm", async () => {
    serveDocumentos();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/documentos/plantel");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("carga los datos, muestra el escudo y envía PUT normalizando opcionales vacíos a null", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_PLANTEL);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/plantel");

    await screen.findByRole("heading", { level: 1, name: "Datos del plantel" }, TIMEOUT);
    const nombreCortoInput = await screen.findByLabelText(/Nombre corto/i, undefined, TIMEOUT);
    const directorInput = screen.getByLabelText(/^Director\(a\)$/i);
    const rifInput = screen.getByLabelText(/^RIF$/i);

    expect(await screen.findByAltText("Escudo del plantel", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Escudo base")).toBeInTheDocument();

    await user.clear(nombreCortoInput);
    await user.type(nombreCortoInput, "UEP La Candelaria");
    await user.clear(directorInput);
    await user.type(directorInput, "Ana Sofía Rojas");
    await user.clear(rifInput);

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      const putCall = calls.find((c) => c.method === "PUT" && c.path === "/documentos/plantel");
      expect(putCall).toBeDefined();
      expect(putCall.body.nombre_corto).toBe("UEP La Candelaria");
      expect(putCall.body.director_nombre).toBe("Ana Sofía Rojas");
      expect(putCall.body.rif).toBeNull();
    });
  });

  test("sube un escudo PNG personalizado y permite restaurar el escudo base", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_PLANTEL);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/plantel");
    await screen.findByRole("heading", { level: 1, name: "Datos del plantel" }, TIMEOUT);

    const fileInput = screen.getByLabelText("Seleccionar archivo");
    const pngFile = new File(["fake-png"], "nuevo-escudo.png", { type: "image/png" });
    await user.upload(fileInput, pngFile);

    await user.click(screen.getByRole("button", { name: "Subir escudo" }));

    await waitFor(() => {
      const postCall = calls.find((c) => c.method === "POST" && c.path === "/documentos/plantel/escudo");
      expect(postCall).toBeDefined();
      expect(postCall.body).toBeInstanceOf(FormData);
      expect(postCall.body.get("escudo")?.name).toBe("nuevo-escudo.png");
    });

    expect(await screen.findByText("Personalizado", undefined, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Restaurar escudo base" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(dialog).getByRole("button", { name: "Restaurar escudo base" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "DELETE" && c.path === "/documentos/plantel/escudo")).toBe(true);
    });
    expect(await screen.findByText("Escudo base", undefined, TIMEOUT)).toBeInTheDocument();
  });
});
