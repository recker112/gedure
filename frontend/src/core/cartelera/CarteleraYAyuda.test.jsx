import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { renderRoute } from "../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

describe("CarteleraPage y AyudaPage", () => {
  afterEach(resetAuth);

  test("CarteleraPage muestra comunicados, marca lectura al abrir y renderiza Markdown", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /comunicacion/cartelera/comunicados": {
        body: {
          status: 200,
          data: [
            {
              id: 3,
              titulo: "Suspensión de clases por jornada",
              cuerpo: "Detalle breve",
              prioridad: "urgente",
              estado: "publicado",
              leido_at: null,
              publicado_at: "2026-12-27T12:00:00Z",
            },
          ],
          meta: { current_page: 1, last_page: 1, per_page: 12, total: 1, from: 1, to: 1 },
        },
      },
      "GET /comunicacion/cartelera/comunicados/3": {
        body: {
          status: 200,
          data: {
            id: 3,
            titulo: "Suspensión de clases por jornada",
            cuerpo: "## Aviso oficial\n\nReanudamos el **lunes**.",
            prioridad: "urgente",
            estado: "publicado",
            leido_at: "2026-12-27T12:30:00Z",
            publicado_at: "2026-12-27T12:00:00Z",
          },
        },
      },
    });

    signIn({ permissions: {}, roles: ["representante"] });
    renderRoute("/gedure/cartelera");

    await user.click(await screen.findByText("Suspensión de clases por jornada", {}, TIMEOUT));
    expect(await screen.findByRole("heading", { level: 2, name: "Aviso oficial" }, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("lunes").tagName).toBe("STRONG");
    expect(backend.calls.some((c) => c.path === "/comunicacion/cartelera/comunicados/3")).toBe(true);
  });

  test("AyudaPage envía reportes, muestra historial y reinicia guías", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /ayuda/reportes": {
        body: {
          status: 200,
          data: [
            {
              id: 1,
              codigo: "SOP-2026-0001",
              origen: "panel",
              categoria: "duda",
              asunto: "Consulta previa",
              mensaje: "¿Dónde veo mi boleta?",
              estado: "resuelto",
              respuesta: "En Mis estudiantes.",
              atendido_por: { id: 1, name: "Admin", username: "admin" },
              created_at: "2026-12-27T10:00:00Z",
            },
          ],
          meta: { current_page: 1, last_page: 1, per_page: 10, total: 1, from: 1, to: 1 },
        },
      },
      "POST /ayuda/reportes": {
        status: 201,
        body: {
          status: 201,
          msg: "Enviado",
          data: { id: 2, codigo: "SOP-2026-0002" },
        },
      },
    });

    signIn({ permissions: {}, roles: ["representante"] });
    renderRoute("/gedure/ayuda");

    expect(await screen.findByText("Consulta previa", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("En Mis estudiantes.")).toBeInTheDocument();

    // Enviar nuevo reporte
    await user.type(screen.getByLabelText(/Asunto/), "Problema al descargar");
    await user.type(screen.getByLabelText(/Mensaje/), "No abre la vista previa.");
    await user.click(screen.getByRole("button", { name: "Enviar reporte" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/ayuda/reportes");
      expect(post?.body).toMatchObject({ asunto: "Problema al descargar", ruta_origen: "/gedure/ayuda" });
    });

    // Reiniciar guías
    await user.click(screen.getByRole("button", { name: "Reiniciar guías" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Reiniciar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/cuenta/tours")).toBe(true);
    });
  });
});
