import { afterEach, describe, expect, test, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoute } from "../../test/renderRoute";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";

const PAGE_1 = {
  status: 200,
  data: [
    {
      id: "n-1",
      type: "boleta_publicada",
      title: "Boleta publicada",
      body: "Boleta del 1.º lapso disponible.",
      url: "/gedure/no-perm",
      data: {},
      read_at: null,
      created_at: "2026-12-27T18:00:00Z",
    },
  ],
  meta: {
    next_cursor: "cursor-2",
    prev_cursor: null,
    per_page: 15,
    has_more: true,
    unread_count: 2,
  },
};

const PAGE_2 = {
  status: 200,
  data: [
    {
      id: "n-2",
      type: "pago_verificado",
      title: "Pago verificado",
      body: "Se acreditaron $25.00.",
      url: null,
      data: {},
      read_at: "2026-12-27T17:00:00Z",
      created_at: "2026-12-27T17:00:00Z",
    },
  ],
  meta: {
    next_cursor: null,
    prev_cursor: "cursor-1",
    per_page: 15,
    has_more: false,
    unread_count: 2,
  },
};

describe("NotificationsBell", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetAuth();
  });

  test("muestra badge, pagina con cursor por scroll infinito, filtra no leídas, marca una y marca todas", async () => {
    const user = userEvent.setup();
    let observerCallback = null;
    let observerObserved = false;
    let observerOptions = null;

    class MockIntersectionObserver {
      constructor(callback, options) {
        observerCallback = callback;
        observerOptions = options;
      }

      observe() {
        observerObserved = true;
      }

      disconnect() {}
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    let unread = 2;
    serveAuth({
      "GET /notificaciones": ({ search }) => {
        if (search.get("cursor") === "cursor-2") {
          return { body: { ...PAGE_2, meta: { ...PAGE_2.meta, unread_count: unread } } };
        }
        if (search.get("solo_no_leidas") === "1") {
          return {
            body: {
              ...PAGE_1,
              data: unread === 0 ? [] : PAGE_1.data,
              meta: { ...PAGE_1.meta, has_more: false, next_cursor: null, unread_count: unread },
            },
          };
        }
        return { body: { ...PAGE_1, meta: { ...PAGE_1.meta, unread_count: unread } } };
      },
      "POST /notificaciones/n-1/leer": () => {
        unread = Math.max(0, unread - 1);
        return {
          body: {
            status: 200,
            msg: "Notificación marcada como leída",
            data: { ...PAGE_1.data[0], read_at: "2026-12-27T18:05:00Z" },
            meta: { unread_count: unread },
          },
        };
      },
      "POST /notificaciones/leer-todas": () => {
        unread = 0;
        return {
          body: {
            status: 200,
            msg: "Todas las notificaciones marcadas como leídas",
            data: { marcadas: 1, unread_count: 0 },
          },
        };
      },
    });

    signIn({
      permissions: {},
      roles: ["owner"],
      is_owner: true,
      user: { unread_notifications_count: 2 },
    });

    const { router } = renderRoute("/gedure");
    const bell = await screen.findByRole("button", { name: "Notificaciones (2 sin leer)" }, { timeout: 8000 });
    await user.click(bell);

    expect(await screen.findByText("Boleta publicada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cargar más" })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(observerObserved).toBe(true);
    });
    expect(observerOptions?.rootMargin).toBe("120px 0px");
    expect(observerOptions?.root).toBeTruthy();

    act(() => {
      observerCallback([{ isIntersecting: true }]);
    });
    expect(await screen.findByText("Pago verificado")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Solo no leídas (2)" }));
    await waitFor(() => {
      expect(screen.queryByText("Pago verificado")).not.toBeInTheDocument();
    });

    await user.click(screen.getByText("Boleta publicada"));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/gedure/no-perm");
    });

    // Reabre y marca todas como leídas
    const bellOne = await screen.findByRole("button", { name: "Notificaciones (1 sin leer)" });
    await user.click(bellOne);
    await user.click(await screen.findByRole("button", { name: "Marcar todas" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Notificaciones", hidden: true })).toBeInTheDocument();
    });
  });
});
