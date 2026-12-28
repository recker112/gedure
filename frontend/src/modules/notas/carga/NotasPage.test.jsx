import { afterEach, describe, expect, test } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveNotas } from "../test/notasBackend";

const TIMEOUT = { timeout: 8000 };

const PROFESOR_NOTAS = {
  permissions: { "notas.nota.update": true },
  roles: ["profesor"],
};

describe("NotasPage (/gedure/notas)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos de notas redirige a /gedure/no-perm", async () => {
    serveNotas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/notas");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra el banner de carga abierta, las secciones accesibles y navega a la planilla", async () => {
    serveNotas();
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/notas");

    await screen.findByRole("heading", { level: 1, name: "Carga de notas" }, TIMEOUT);
    expect(await screen.findByText(/Carga abierta para 2do Lapso/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "1.er Año A" })).toBeInTheDocument();
    expect(screen.getByText("Matemática")).toBeInTheDocument();
    expect(screen.getByText("Cuaderno")).toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: "Cargar notas" });
    await user.click(links[0]);

    await screen.findByRole("heading", { level: 1, name: "Matemática" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/notas/secciones/10/materias/50");
    expect(router.state.location.search).toBe("?lapso=102");
  });

  test("cambiar de lapso a uno cerrado cambia el estado a solo lectura", async () => {
    serveNotas();
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas");
    await screen.findByRole("heading", { level: 1, name: "Carga de notas" }, TIMEOUT);

    await user.click(await screen.findByRole("combobox", { name: "Lapso" }));
    await user.click(await screen.findByRole("option", { name: /1er Lapso/ }));

    expect(await screen.findByText(/1er Lapso está cerrado/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Ver planilla" }).length).toBeGreaterThan(0);
  });
});
