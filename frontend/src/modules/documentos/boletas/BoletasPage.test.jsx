import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveDocumentos } from "../test/documentosBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_BOLETAS = {
  permissions: {
    "documentos.boleta.show": true,
    "documentos.boleta.generar": true,
    "documentos.boleta.publicar": true,
    "academico.periodo.show": true,
    "academico.seccion.show": true,
  },
  roles: ["admin"],
};

describe("BoletasPage (/gedure/documentos)", () => {
  afterEach(() => {
    resetAuth();
    vi.restoreAllMocks();
  });

  test("sin permisos de boletas redirige a /gedure/no-perm", async () => {
    serveDocumentos();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/documentos");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra contadores, estados y permite encolar un lote de la sección", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_BOLETAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos");
    await screen.findByRole("heading", { level: 1, name: "Boletas" }, TIMEOUT);

    expect(await screen.findByText("Ramírez, Sofía", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Sin generar")).toBeInTheDocument();
    expect(screen.getByText("Borrador")).toBeInTheDocument();
    expect(screen.getByText("Publicada")).toBeInTheDocument();
    expect(screen.getByText("Desactualizada")).toBeInTheDocument();
    expect(screen.getByText("Retenida por mora")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Generar / actualizar lote" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(dialog).getByRole("button", { name: "Encolar generación" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/documentos/boletas/secciones/10/lotes");
      expect(post).toBeDefined();
      expect(post.body.lapso_hasta).toBe(1);
    });
    expect(await screen.findByText(/Generando boletas en cola/, undefined, TIMEOUT)).toBeInTheDocument();
  });

  test("genera boleta individual, publica/despublica y encola lotes del periodo", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_BOLETAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos");
    await screen.findByText("Ramírez, Sofía", undefined, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Generar boleta de Ramírez, Sofía" }));
    const indDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(indDialog).getByRole("button", { name: "Generar boleta" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/documentos/boletas/inscripciones/1001")).toBe(true);
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(await screen.findByRole("button", { name: "Publicar boleta de Torres, Lucas" }, TIMEOUT));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/documentos/boletas/501/publicar")).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Despublicar boleta de Díaz, Valentina" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/documentos/boletas/502/despublicar")).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Acciones del periodo" }));
    await user.click(await screen.findByRole("menuitem", { name: "Generar boletas del periodo" }, TIMEOUT));
    const perDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(perDialog).getByRole("button", { name: "Encolar generación" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/documentos/boletas/periodos/1/lotes")).toBe(true);
    });
  });

  test("descarga PDF individual y ZIP de la sección con downloadBlob", async () => {
    const createObjectURL = vi.fn(() => "blob:mock-doc");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true, writable: true });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const { calls } = serveDocumentos();
    signIn(ADMIN_BOLETAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos");
    await screen.findByText("Díaz, Valentina", undefined, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Descargar PDF de Díaz, Valentina" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "GET" && c.path === "/documentos/boletas/502/descargar")).toBe(true);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getByRole("button", { name: "Descargar ZIP" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "GET" && c.path === "/documentos/boletas/secciones/10/zip")).toBe(true);
      expect(createObjectURL).toHaveBeenCalledTimes(2);
    });
  });
});
