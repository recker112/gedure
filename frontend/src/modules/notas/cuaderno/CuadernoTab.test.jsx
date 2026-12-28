import { afterEach, describe, expect, test } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveNotas } from "../test/notasBackend";

const TIMEOUT = { timeout: 8000 };

const PROFESOR_NOTAS = {
  permissions: { "notas.nota.update": true },
  roles: ["profesor"],
};

describe("CuadernoTab (Cuaderno de evaluaciones opcional)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("permite guardar parciales con proyección en vivo y volcar definitivas al lapso", async () => {
    serveNotas({}, { puedeEditar: true });
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/materias/50?lapso=102");

    await screen.findByRole("heading", { level: 1, name: "Matemática" }, TIMEOUT);
    await user.click(screen.getByRole("tab", { name: /Cuaderno de evaluaciones/ }));

    expect(await screen.findByText("Ponderación del cuaderno: 100% / 100%", {}, TIMEOUT)).toBeInTheDocument();
    // Diego Alvarado ya tiene 18 (40%) y 15 (60%) → acumulado 16.20, proyectada 16
    expect(screen.getByText("16.20")).toBeInTheDocument();

    // Cargamos las dos evaluaciones parciales de Sofía Briceño: 14 (40%) + 19 (60%) = 17.00 → 17
    const tallerSofia = screen.getByRole("textbox", { name: "Taller 1 de Briceño, Sofía" });
    const examenSofia = screen.getByRole("textbox", { name: "Examen final de Briceño, Sofía" });
    await user.type(tallerSofia, "14");
    await user.type(examenSofia, "19");

    // Proyección en vivo antes de guardar
    expect(screen.getByText("17.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volcar al lapso" })).toBeDisabled();

    const saveBar = await screen.findByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    // Al guardarse, Volcar al lapso se habilita
    const volcarBtn = screen.getByRole("button", { name: "Volcar al lapso" });
    await screen.findByText("17.00", {}, TIMEOUT);
    expect(volcarBtn).toBeEnabled();

    await user.click(volcarBtn);
    const dialog = await screen.findByRole("dialog", { name: "Volcar definitivas al lapso" });
    expect(within(dialog).getByText(/Se volcarán 2 de 2 estudiantes/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Volcar 2 notas" }));

    // Volvemos a la pestaña de Notas del lapso y comprobamos 2/2 cargadas y origen Cuaderno
    await user.click(await screen.findByRole("tab", { name: "Notas del lapso" }, TIMEOUT));
    expect(await screen.findByText("2/2 cargadas", {}, TIMEOUT)).toBeInTheDocument();
    expect((await screen.findAllByText("Cuaderno", {}, TIMEOUT)).length).toBeGreaterThanOrEqual(2);
  });

  test("en cuaderno vacío permite crear y eliminar una evaluación parcial", async () => {
    serveNotas({}, { puedeEditar: true });
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/materias/51?lapso=102&tab=cuaderno");

    await screen.findByRole("heading", { level: 1, name: "Castellano" }, TIMEOUT);
    expect(await screen.findByText("Cuaderno sin evaluaciones parciales", {}, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Crear primera evaluación" }));
    const dialog = await screen.findByRole("dialog", { name: "Nueva evaluación parcial" });

    await user.type(within(dialog).getByLabelText(/^Título de la evaluación/), "Ensayo crítico");
    await user.type(within(dialog).getByLabelText(/^Porcentaje/), "35");
    await user.click(within(dialog).getByRole("button", { name: "Crear evaluación" }));

    expect(await screen.findByText("Ponderación del cuaderno: 35% / 100%", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Ensayo crítico")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Volcar al lapso" }, TIMEOUT)).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Eliminar evaluación Ensayo crítico" }));
    const confirm = await screen.findByRole("dialog", { name: "Eliminar evaluación parcial" });
    await user.click(within(confirm).getByRole("button", { name: "Eliminar" }));

    expect(await screen.findByText("Cuaderno sin evaluaciones parciales", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("en Primaria no muestra la pestaña Cuaderno de evaluaciones", async () => {
    serveNotas({}, { puedeEditar: true });
    signIn(PROFESOR_NOTAS);

    renderRoute("/gedure/notas/secciones/20/materias/60?lapso=102");

    await screen.findByRole("heading", { level: 1, name: "Áreas integrales" }, TIMEOUT);
    expect(screen.queryByRole("tab", { name: /Cuaderno/ })).not.toBeInTheDocument();
  });
});
