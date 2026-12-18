import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveDocumentos } from "../test/documentosBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_PLANTILLAS = {
  permissions: { "documentos.plantilla.update": true },
  roles: ["admin"],
};

describe("PlantillasPage (/gedure/documentos/plantillas)", () => {
  afterEach(() => {
    resetAuth();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("sin permiso documentos.plantilla.update redirige a /gedure/no-perm", async () => {
    serveDocumentos();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/documentos/plantillas");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("lista las 4 plantillas y abre marcadores mostrando variables desconocidas", async () => {
    serveDocumentos();
    signIn(ADMIN_PLANTILLAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/plantillas");

    await screen.findByRole("heading", { level: 1, name: "Plantillas Word" }, TIMEOUT);
    expect(screen.getByRole("heading", { level: 2, name: "Resumen Final — Media Técnica" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Resumen Final — Primaria" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Notas Certificadas — Media Técnica" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Constancia de Estudios" })).toBeInTheDocument();
    expect(screen.getByText("1 no reconocido")).toBeInTheDocument();

    const verMarcadoresBtns = screen.getAllByRole("button", { name: "Ver marcadores" });
    await user.click(verMarcadoresBtns[1]);

    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    expect(within(dialog).getByText(/\$\{campo_invalido\}/)).toBeInTheDocument();
    expect(within(dialog).getByText("${est_literal_final}")).toBeInTheDocument();
    expect(within(dialog).getAllByText("En plantilla").length).toBeGreaterThan(0);
  });

  test("sube un archivo .docx, actualiza la tarjeta a Personalizada y permite restaurar base", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_PLANTILLAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/plantillas");
    await screen.findByRole("heading", { level: 2, name: "Resumen Final — Media Técnica" }, TIMEOUT);

    const subirBtns = screen.getAllByRole("button", { name: "Subir .docx" });
    await user.click(subirBtns[0]);

    const uploadDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    const fileInput = within(uploadDialog).getByLabelText("Seleccionar archivo");
    const docxFile = new File(["fake-docx"], "resumen_mt_oficial.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    await user.upload(fileInput, docxFile);

    await user.click(within(uploadDialog).getByRole("button", { name: "Subir plantilla" }));

    await waitFor(() => {
      const postCall = calls.find((c) => c.method === "POST" && c.path === "/documentos/plantillas/1/archivo");
      expect(postCall).toBeDefined();
      expect(postCall.body).toBeInstanceOf(FormData);
      expect(postCall.body.get("archivo")?.name).toBe("resumen_mt_oficial.docx");
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/resumen_mt_oficial\.docx/, undefined, TIMEOUT)).toBeInTheDocument();

    const restoreBtns = await screen.findAllByRole("button", { name: "Restaurar base" }, TIMEOUT);
    await user.click(restoreBtns[0]);

    const confirmDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(confirmDialog).getByRole("button", { name: "Restaurar base" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "DELETE" && c.path === "/documentos/plantillas/1/archivo")).toBe(true);
    });
  });

  test("descarga una plantilla usando downloadBlob", async () => {
    const createObjectURL = vi.fn(() => "blob:mock-plantilla");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true, writable: true });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const { calls } = serveDocumentos();
    signIn(ADMIN_PLANTILLAS);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/plantillas");
    await screen.findByRole("heading", { level: 2, name: "Resumen Final — Media Técnica" }, TIMEOUT);

    const downloadBtns = screen.getAllByRole("button", { name: "Descargar plantilla" });
    await user.click(downloadBtns[0]);

    await waitFor(() => {
      expect(calls.some((c) => c.method === "GET" && c.path === "/documentos/plantillas/1/descargar")).toBe(true);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-plantilla");
    });
  });
});
