import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveDocumentos } from "../test/documentosBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_OFICIALES = {
  permissions: {
    "documentos.oficial.show": true,
    "documentos.oficial.generar": true,
    "academico.periodo.show": true,
    "academico.seccion.show": true,
    "usuarios.estudiante.show": true,
  },
  roles: ["admin"],
};

function stubDownload() {
  const createObjectURL = vi.fn(() => "blob:mock-docx");
  const revokeObjectURL = vi.fn();
  Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });
  Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true, writable: true });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  return { createObjectURL, revokeObjectURL };
}

describe("DocumentosOficialesPage (/gedure/documentos/oficiales)", () => {
  afterEach(() => {
    resetAuth();
    vi.restoreAllMocks();
  });

  test("sin permisos de documentos oficiales redirige a /gedure/no-perm", async () => {
    serveDocumentos();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/documentos/oficiales");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra tarjetas de emisión, historial, filtro por tipo y descarga .docx", async () => {
    const { createObjectURL } = stubDownload();
    const { calls } = serveDocumentos();
    signIn(ADMIN_OFICIALES);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/oficiales");
    await screen.findByRole("heading", { level: 1, name: "Documentos oficiales" }, TIMEOUT);

    expect(screen.getByRole("heading", { level: 2, name: "Resumen Final de Evaluación" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Notas Certificadas" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Constancia de Estudios" })).toBeInTheDocument();
    expect(
      await screen.findByText("constancia-estudios-31234567-ramirez-2025-2026.docx", undefined, TIMEOUT),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Tipo de documento" }));
    await user.click(await screen.findByRole("option", { name: "Constancia de Estudios" }, TIMEOUT));

    await waitFor(() => {
      expect(
        calls.some(
          (c) => c.method === "GET" && c.path === "/documentos/oficiales" && c.search.get("tipo") === "constancia_estudios",
        ),
      ).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Descargar .docx" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "GET" && c.path === "/documentos/oficiales/801/descargar")).toBe(true);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
    });
  });

  test("encola Resumen Final y muestra el banner de progreso", async () => {
    const { calls } = serveDocumentos();
    signIn(ADMIN_OFICIALES);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/oficiales");
    await screen.findByRole("button", { name: "Emitir resumen" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Emitir resumen" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await waitFor(() => {
      expect(within(dialog).getByRole("button", { name: "Encolar Resumen Final" })).toBeEnabled();
    });
    await user.click(within(dialog).getByRole("button", { name: "Encolar Resumen Final" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/documentos/oficiales/resumen-final");
      expect(post).toBeDefined();
      expect(post.body.seccion_id).toBe(10);
      expect(post.body.tipo_evaluacion).toBe("final");
    });
    expect(await screen.findByText(/Generando Resumen Final en cola/, undefined, TIMEOUT)).toBeInTheDocument();
  });

  test("emite Notas Certificadas y Constancia de Estudios con estudiante preseleccionado", async () => {
    const { createObjectURL } = stubDownload();
    const { calls } = serveDocumentos();
    signIn(ADMIN_OFICIALES);
    const user = userEvent.setup();

    renderRoute("/gedure/documentos/oficiales?estudiante_id=10");
    await screen.findByText("Estudiante seleccionado:", undefined, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Emitir notas" }));
    const ncDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(ncDialog).getByRole("button", { name: "Generar y descargar" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/documentos/oficiales/notas-certificadas");
      expect(post).toBeDefined();
      expect(post.body.estudiante_id).toBe(10);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Emitir constancia" }));
    const cDialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(cDialog).getByLabelText(/Motivo/i), "Trámite de beca");
    await user.click(within(cDialog).getByRole("button", { name: "Generar y descargar" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/documentos/oficiales/constancia-estudios");
      expect(post).toBeDefined();
      expect(post.body.estudiante_id).toBe(10);
      expect(post.body.motivo).toBe("Trámite de beca");
      expect(createObjectURL).toHaveBeenCalledTimes(2);
    });
  });
});
