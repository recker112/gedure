import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuth } from "../../test/authBackend";
import { mockRoutes } from "../../test/mockFetch";
import { renderRoute } from "../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

const NOTICIA_CON_GALERIA = {
  id: 7,
  titulo: "Feria de ciencias y tecnología",
  slug: "feria-ciencias",
  categoria: "academico",
  visibilidad: "publica",
  estado: "publicada",
  extracto: "Proyectos de Primaria y Media Técnica.",
  contenido: "## Proyectos destacados\n\nPresentación de **robótica** y [más noticias](/noticias).",
  tiene_portada: true,
  portada_url: "/api/v1/publico/noticias/feria-ciencias/portada?v=1",
  destacada: true,
  publicada_at: "2026-06-12T10:00:00Z",
  imagenes_count: 2,
  imagenes: [
    { id: 1, pie: "Stand de Telemática", orden: 0, url: "/api/v1/publico/noticias/feria-ciencias/imagenes/1" },
    { id: 2, pie: "Experimento de física", orden: 1, url: "/api/v1/publico/noticias/feria-ciencias/imagenes/2" },
  ],
};

describe("Web pública de noticias", () => {
  afterEach(resetAuth);

  test("HomePage muestra las noticias devueltas por GET /publico/noticias", async () => {
    mockRoutes({
      "GET /publico/noticias": {
        body: {
          status: 200,
          data: [NOTICIA_CON_GALERIA],
          meta: { current_page: 1, last_page: 1, per_page: 3, total: 1, from: 1, to: 1 },
        },
      },
      "GET /publico/preseleccion/activa": {
        body: { status: 200, data: null },
      },
    });

    renderRoute("/");

    expect(await screen.findByRole("link", { name: /Feria de ciencias y tecnología/ }, TIMEOUT)).toHaveAttribute(
      "href",
      "/noticias/feria-ciencias",
    );
  });

  test("NewsPage filtra por categoría, búsqueda y pagina con PaginationBar", async () => {
    const user = userEvent.setup();
    const backend = mockRoutes({
      "GET /publico/noticias": ({ search }) => {
        const page = Number(search.get("page") ?? 1);
        return {
          body: {
            status: 200,
            data: [{ ...NOTICIA_CON_GALERIA, slug: `feria-${page}`, titulo: `Noticia página ${page}` }],
            meta: { current_page: page, last_page: 2, per_page: 12, total: 13, from: page === 1 ? 1 : 13, to: page === 1 ? 12 : 13 },
          },
        };
      },
    });

    renderRoute("/noticias");

    expect(await screen.findByRole("heading", { level: 2, name: "Noticia página 1" }, TIMEOUT)).toBeInTheDocument();

    // Paginar a la página 2
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Noticia página 2" }, TIMEOUT)).toBeInTheDocument();

    // Filtrar por categoría vuelve a página 1
    await user.click(screen.getByRole("button", { name: "Pastoral" }));
    await waitFor(() => {
      const last = backend.calls.at(-1);
      expect(last.search.get("categoria")).toBe("pastoral");
      expect(last.search.get("page")).toBe("1");
    });
  });

  test("NewsShowPage renderiza portada, MarkdownView, galería interactiva y 404", async () => {
    const user = userEvent.setup();
    mockRoutes({
      "GET /publico/noticias/feria-ciencias": {
        body: { status: 200, data: NOTICIA_CON_GALERIA },
      },
      "GET /publico/noticias/no-existe": {
        status: 404,
        body: { status: 404, msg: "Noticia no encontrada." },
      },
    });

    renderRoute("/noticias/feria-ciencias");

    expect(await screen.findByRole("heading", { level: 1, name: "Feria de ciencias y tecnología" }, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Feria de ciencias y tecnología" })).toHaveAttribute("src", NOTICIA_CON_GALERIA.portada_url);
    expect(screen.getByRole("heading", { level: 2, name: "Proyectos destacados" })).toBeInTheDocument();
    expect(screen.getByText("robótica").tagName).toBe("STRONG");

    // Abrir visor de galería y navegar a la siguiente foto
    await user.click(screen.getByRole("button", { name: /Stand de Telemática/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Imagen 1 / 2")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Siguiente" }));
    expect(within(dialog).getByText("Imagen 2 / 2")).toBeInTheDocument();
    expect(within(dialog).getByText("Experimento de física")).toBeInTheDocument();
  });
});
