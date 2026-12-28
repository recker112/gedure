import { afterEach, describe, expect, test } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import store from "../../../store";
import { setLastAcademicEvent } from "../../../store/reducers/realtime/realtimeReducer";
import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveNotas } from "../test/notasBackend";

const TIMEOUT = { timeout: 8000 };

const PROFESOR_NOTAS = {
  permissions: { "notas.nota.update": true },
  roles: ["profesor"],
};

const ADMIN_CORREGIR = {
  permissions: {
    "notas.nota.show": true,
    "notas.nota.update": true,
    "notas.nota.corregir": true,
  },
  roles: ["admin"],
};

describe("PlanillaCargaPage (/gedure/notas/secciones/:seccionId/materias/:materiaId)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("Media Técnica: edita y guarda calificaciones numéricas en lote y abre el historial", async () => {
    serveNotas({}, { puedeEditar: true, puedeCorregir: false });
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/materias/50?lapso=102");

    await screen.findByRole("heading", { level: 1, name: "Matemática" }, TIMEOUT);
    expect(screen.getByText("1/2 cargadas")).toBeInTheDocument();

    const inputSofia = screen.getByRole("textbox", { name: "Nota de Briceño, Sofía" });
    await user.type(inputSofia, "18");

    const saveBar = await screen.findByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("2/2 cargadas", {}, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Historial" }));
    const drawer = await screen.findByRole("dialog", { name: /Historial · Matemática/ });
    expect(await within(drawer).findByText(/18 pts/)).toBeInTheDocument();
  });

  test("Primaria: carga literal (A–E) con descripción cualitativa obligatoria", async () => {
    serveNotas({}, { puedeEditar: true, puedeCorregir: false });
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/20/materias/60?lapso=102");

    await screen.findByRole("heading", { level: 1, name: "Áreas integrales" }, TIMEOUT);
    expect(screen.getByText("1/2 cargadas")).toBeInTheDocument();

    const selects = screen.getAllByRole("combobox", { name: "Literal" });
    await user.click(selects[1]);
    await user.click(await screen.findByRole("option", { name: "B · Distinguido" }));

    const descInput = screen.getByRole("textbox", { name: "Descripción de Duarte, Lucía" });
    await user.type(descInput, "Muestra buen dominio de lectura y trabajo en equipo.");

    const saveBar = await screen.findByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("2/2 cargadas", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("lapso cerrado en solo lectura permite corregir post-cierre con motivo obligatorio", async () => {
    serveNotas({}, { puedeEditar: true, puedeCorregir: true });
    signIn(ADMIN_CORREGIR);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/materias/50?lapso=101");

    await screen.findByRole("heading", { level: 1, name: "Matemática" }, TIMEOUT);
    expect(screen.getByText(/1er Lapso está cerrado/)).toBeInTheDocument();
    expect(screen.getByText("08")).toBeInTheDocument();

    const botonesCorregir = screen.getAllByRole("button", { name: "Corregir" });
    await user.click(botonesCorregir[0]);

    const dialog = await screen.findByRole("dialog", { name: "Corregir calificación" });
    const notaInput = within(dialog).getByLabelText(/^Calificación \(1–20\)/);
    await user.clear(notaInput);
    await user.type(notaInput, "13");

    // Intentar enviar sin motivo muestra error
    await user.click(within(dialog).getByRole("button", { name: "Guardar corrección" }));
    expect(within(dialog).getByText(/Indica un motivo de al menos 5 caracteres/)).toBeInTheDocument();

    const motivoInput = within(dialog).getByLabelText(/^Motivo de la corrección/);
    await user.type(motivoInput, "Error de transcripción verificado con acta.");
    await user.click(within(dialog).getByRole("button", { name: "Guardar corrección" }));

    expect(await screen.findByText("13", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Corrección")).toBeInTheDocument();
  });

  test("un evento académico remoto muestra aviso no destructivo sin borrar lo escrito", async () => {
    serveNotas({}, { puedeEditar: true, puedeCorregir: false });
    signIn(PROFESOR_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/materias/50?lapso=102");

    await screen.findByRole("heading", { level: 1, name: "Matemática" }, TIMEOUT);
    const inputSofia = screen.getByRole("textbox", { name: "Nota de Briceño, Sofía" });
    await user.type(inputSofia, "17");

    act(() => {
      store.dispatch(
        setLastAcademicEvent({
          periodo_id: 1,
          lapso_id: 102,
          accion: "carga_cerrada",
          at: Date.now() + 1000,
        }),
      );
    });

    expect(
      await screen.findByText(/El estado de carga de este periodo o lapso cambió/),
    ).toBeInTheDocument();
    expect(inputSofia).toHaveValue("17");
  });
});
