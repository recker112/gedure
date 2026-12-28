import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { renderRoute } from "../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

const COMUNICADO = {
  id: 1,
  titulo: "Reunión de representantes",
  cuerpo: "## Convocatoria\n\nAsistencia importante.",
  prioridad: "importante",
  estado: "borrador",
  audiencia_tipo: "todos",
  audiencia_config: null,
  enviar_correo: false,
  total_destinatarios: 0,
  enviados_count: 0,
  leidos_count: 0,
  publicado_at: null,
  created_at: "2026-12-27T12:00:00Z",
};

const NOTICIA = {
  id: 5,
  titulo: "Feria escolar 2026",
  slug: "feria-escolar-2026",
  categoria: "academico",
  visibilidad: "publica",
  estado: "borrador",
  extracto: "Exposición de proyectos.",
  contenido: "Texto de prueba.",
  tiene_portada: false,
  portada_url: null,
  destacada: false,
  publicada_at: null,
  imagenes_count: 0,
  imagenes: [],
  created_at: "2026-12-27T12:00:00Z",
};

const REPORTE = {
  id: 9,
  codigo: "SOP-2026-0009",
  origen: "contacto_web",
  categoria: "contacto",
  asunto: "Consulta de cupos",
  mensaje: "¿Hay cupos para 4.º grado?",
  nombre_contacto: "María Pérez",
  email_contacto: "maria@example.com",
  telefono_contacto: "0412-1234567",
  estado: "abierto",
  respuesta: null,
  created_at: "2026-12-27T12:00:00Z",
  updated_at: "2026-12-27T12:00:00Z",
};

describe("Módulo comunicación", () => {
  afterEach(resetAuth);

  test("ComunicadosPage lista, crea borrador con preview de audiencia y publica (202)", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /comunicacion/comunicados": {
        body: {
          status: 200,
          data: [COMUNICADO],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
        },
      },
      "POST /comunicacion/comunicados/preview-audiencia": {
        body: { status: 200, data: { total: 12, muestra: [{ id: 1, name: "Ana López", username: "12345678" }] } },
      },
      "POST /comunicacion/comunicados": {
        status: 201,
        body: { status: 201, msg: "Creado", data: { ...COMUNICADO, id: 2, titulo: "Nuevo aviso" } },
      },
      "POST /comunicacion/comunicados/1/publicar": {
        status: 202,
        body: { status: 202, msg: "Enviando", data: { ...COMUNICADO, estado: "enviando", total_destinatarios: 12 } },
      },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/comunicacion");

    expect(await screen.findByText("Reunión de representantes", {}, TIMEOUT)).toBeInTheDocument();

    // Crear borrador + preview audiencia
    await user.click(screen.getByRole("button", { name: "Nuevo comunicado" }));
    await user.type(await screen.findByLabelText(/Título/), "Nuevo aviso");
    await user.click(screen.getByRole("button", { name: "Calcular destinatarios" }));
    expect(await screen.findByText(/Ana López/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Contenido/), "Detalles **importantes**.");
    await user.click(screen.getByRole("button", { name: "Guardar borrador" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/comunicacion/comunicados")).toBe(true);
    });

    // Publicar comunicado existente (esperar a que cierre la transición del panel)
    await user.click(await screen.findByRole("button", { name: "Publicar Reunión de representantes" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Publicar y enviar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/comunicacion/comunicados/1/publicar")).toBe(true);
    });
  });

  test("NoticiasPage lista y publica una noticia", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /comunicacion/noticias": {
        body: {
          status: 200,
          data: [NOTICIA],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
        },
      },
      "POST /comunicacion/noticias/5/publicar": {
        body: { status: 200, msg: "Publicada", data: { ...NOTICIA, estado: "publicada" } },
      },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/comunicacion/noticias");

    expect(await screen.findByText("Feria escolar 2026", {}, TIMEOUT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Publicar Feria escolar 2026" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/comunicacion/noticias/5/publicar")).toBe(true);
    });
  });

  test("SoportePage permite abrir y responder un contacto web", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /comunicacion/soporte": {
        body: {
          status: 200,
          data: [REPORTE],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
        },
      },
      "PATCH /comunicacion/soporte/9": {
        body: { status: 200, msg: "Actualizado", data: { ...REPORTE, estado: "resuelto", respuesta: "Sí hay cupos." } },
      },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/comunicacion/soporte");

    expect(await screen.findByText("Consulta de cupos", {}, TIMEOUT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver SOP-2026-0009" }));

    await user.type(await screen.findByLabelText("Respuesta"), "Sí hay cupos.");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      const patch = backend.calls.find((c) => c.method === "PATCH" && c.path === "/comunicacion/soporte/9");
      expect(patch?.body).toMatchObject({ respuesta: "Sí hay cupos.", enviar_correo: true });
    });
  });
});
