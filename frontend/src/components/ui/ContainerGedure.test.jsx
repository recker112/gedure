import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import store from "../../store";
import { renderRoute } from "../../test/renderRoute";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";

/**
 * En la fase 0 no hay módulos reales: se registra la plantilla
 * (modules/_plantilla) para probar la carcasa con un módulo de verdad
 * (registro → menú contextual + Cambiar módulo, moduleRoute → guards).
 */
vi.mock("../../apps/registry", async (importOriginal) => {
  const original = await importOriginal();
  const { default: plantilla } = await import("../../modules/_plantilla/config");
  return { ...original, modules: original.createRegistry([plantilla]) };
});
vi.mock("../../apps/routes", async () => {
  const plantilla = await import("../../modules/_plantilla/routes");
  return { moduleRoutes: [plantilla.default], publicModuleRoutes: [] };
});

const TIMEOUT = { timeout: 8000 };
const findH1 = (name) => screen.findByRole("heading", { level: 1, name }, TIMEOUT);
const MENU = { name: "Menú del panel" };

const OWNER = { permissions: {}, roles: ["owner"], is_owner: true };

async function openMenu(user) {
  await user.click(screen.getByRole("button", { name: "Abrir menú" }));
  return screen.findByRole("navigation", MENU);
}

describe("carcasa del panel (navegación contextual + BottomNav)", () => {
  afterEach(() => {
    resetAuth();
    window.localStorage.clear();
  });

  test("el menú está cerrado al entrar y desde Inicio ofrece «Cambiar módulo»", async () => {
    serveAuth();
    signIn(OWNER);
    const user = userEvent.setup();
    renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    expect(screen.queryByRole("navigation", MENU)).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();

    await openMenu(user);
    await user.click(screen.getByRole("button", { name: "Cambiar módulo" }));
    expect(await screen.findByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/gedure");
    expect(screen.getByRole("link", { name: "Plantilla" })).toHaveAttribute("href", "/gedure/plantilla");
  });

  test("entrar a un módulo muestra en el Drawer solo sus secciones contextuales y marca el activo", async () => {
    serveAuth();
    signIn(OWNER);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    // Cambiar de módulo desde el selector contextual
    await openMenu(user);
    await user.click(screen.getByRole("button", { name: "Cambiar módulo" }));
    await user.click(await screen.findByRole("link", { name: "Plantilla" }));

    await findH1("Plantilla");
    expect(router.state.location.pathname).toBe("/gedure/plantilla");
    await waitFor(() => expect(screen.queryByRole("navigation", MENU)).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: "Gedure, ir al inicio del panel" })).toHaveTextContent("Plantilla");

    // Ahora el Drawer muestra solo las subrutas del módulo activo (Plantilla)
    const nav = await openMenu(user);
    expect(within(nav).getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
    await user.click(within(nav).getByRole("link", { name: "Elementos" }));

    expect(router.state.location.pathname).toBe("/gedure/plantilla/elementos");
    await waitFor(() => expect(screen.queryByRole("navigation", MENU)).not.toBeInTheDocument());

    const reopened = await openMenu(user);
    expect(within(reopened).getByRole("link", { name: "Elementos" })).toHaveAttribute("aria-current", "page");

    // Grupo colapsable "Ajustes" -> "Avanzado"
    await user.click(within(reopened).getByRole("button", { name: "Ajustes" }));
    expect(within(reopened).getByRole("link", { name: "Avanzado" })).toHaveAttribute("href", "/gedure/plantilla/ajustes/avanzado");
  });

  test("Escape cierra el menú", async () => {
    serveAuth();
    signIn(OWNER);
    const user = userEvent.setup();
    renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    await openMenu(user);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("navigation", MENU)).not.toBeInTheDocument());
  });

  test("el menú contextual solo muestra lo que permiten los permisos de la sesión", async () => {
    serveAuth();
    signIn({ permissions: { "plantilla.elemento.show": true } });
    const user = userEvent.setup();
    renderRoute("/gedure/plantilla/elementos");
    await findH1("Plantilla");

    const nav = await openMenu(user);
    expect(within(nav).getByRole("link", { name: "Elementos" })).toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: "Ajustes" })).not.toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Avanzado" })).not.toBeInTheDocument();
  });

  test("la barra inferior móvil (BottomNav) abre Menú y Cuenta con Apariencia", async () => {
    serveAuth();
    signIn(OWNER);
    const user = userEvent.setup();
    renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    // En jsdom el ancho por defecto es 1024px (>= md), así que el BottomNav tiene
    // `display: none` y AccName devuelve nombre vacío; lo ubicamos por su aria-label.
    const bottomNav = screen
      .getAllByRole("navigation", { hidden: true })
      .find((el) => el.getAttribute("aria-label") === "Navegación principal");
    expect(bottomNav).toBeInTheDocument();
    expect(within(bottomNav).getByRole("link", { name: "Inicio", hidden: true })).toHaveAttribute("aria-current", "page");

    await user.click(within(bottomNav).getByRole("button", { name: "Menú", hidden: true }));
    expect(await screen.findByRole("navigation", MENU)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("navigation", MENU)).not.toBeInTheDocument());

    await user.click(within(bottomNav).getByRole("button", { name: "Cuenta de usuario", hidden: true }));
    const accountMenu = await screen.findByRole("menu", { name: "Cuenta de usuario" });
    const before = store.getState().userConfig.theme;
    await user.click(within(accountMenu).getByRole("button", { name: /Apariencia/ }));
    await user.click(within(accountMenu).getByRole("button", { name: before === "dark" ? "Claro" : "Oscuro" }));
    expect(store.getState().userConfig.theme).not.toBe(before);
  });

  test("Inicio (Hub) ofrece filas de acceso a los módulos visibles", async () => {
    serveAuth();
    signIn(OWNER);
    renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    expect(screen.getByRole("link", { name: /Plantilla/ })).toHaveAttribute("href", "/gedure/plantilla");
  });

  test("sin módulos visibles, Inicio lo explica en vez de mostrar accesos", async () => {
    serveAuth();
    signIn({ permissions: {} });
    renderRoute("/gedure");
    await findH1(/Hola, Administrador/);

    expect(screen.getByText("Aún no hay secciones disponibles para tu cuenta")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Plantilla/ })).not.toBeInTheDocument();
  });

  test("sin el permiso del módulo, su URL lleva a /gedure/no-perm dentro del panel", async () => {
    serveAuth();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/plantilla");

    await findH1("No tienes permiso para ver esta página");
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
    expect(screen.getByRole("button", { name: "Abrir menú" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/gedure");
  });

  test("con el permiso del módulo pero no el de la entrada (allPermissions), también a no-perm", async () => {
    serveAuth();
    signIn({ permissions: { "plantilla.ajuste.show": true } });
    const { router } = renderRoute("/gedure/plantilla/ajustes/avanzado");

    await findH1("No tienes permiso para ver esta página");
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("con los permisos de la entrada, la pantalla se pinta en el panel", async () => {
    serveAuth();
    signIn({ permissions: { "plantilla.ajuste.show": true, "plantilla.ajuste.update": true } });
    const { router } = renderRoute("/gedure/plantilla/ajustes/avanzado");

    await findH1("Plantilla");
    expect(router.state.location.pathname).toBe("/gedure/plantilla/ajustes/avanzado");
  });

  test("una URL inexistente del panel muestra su 404 sin perder la carcasa", async () => {
    serveAuth();
    signIn(OWNER);
    renderRoute("/gedure/no-existe");

    await findH1("Página no encontrada");
    expect(screen.getByRole("button", { name: "Abrir menú" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/gedure");
  });
});
