import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveFinanzas } from "../test/finanzasBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_PAGOS = {
  permissions: {
    "finanzas.pago.show": true,
    "finanzas.pago.verificar": true,
    "finanzas.conciliacion.create": true,
  },
  roles: ["admin"],
};

describe("PagosYConciliacionPage (/gedure/finanzas/pagos)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos redirige a /gedure/no-perm", async () => {
    serveFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/finanzas/pagos");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("lista pagos por revisar, aprueba vinculando movimiento y rechaza otro con motivo", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_PAGOS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/pagos");

    await screen.findByRole("heading", { level: 1, name: "Pagos y conciliación" }, TIMEOUT);
    expect(await screen.findByText("Ana Pérez", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Luis Gómez")).toBeInTheDocument();

    const rowAna = screen.getByText("Ana Pérez").closest("tr");
    await user.click(within(rowAna).getByRole("button", { name: "Ver detalle" }));

    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    expect(await within(dialog).findByText(/Ref\. 29374638/, undefined, TIMEOUT)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Aprobar pago" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/pagos/1/aprobar");
      expect(post?.body.movimiento_bancario_id).toBe(10);
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const rowLuis = (await screen.findByText("Luis Gómez", undefined, TIMEOUT)).closest("tr");
    await user.click(within(rowLuis).getByRole("button", { name: "Ver detalle" }));
    const dialog2 = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(dialog2).getByRole("button", { name: "Rechazar" }));
    await user.type(within(dialog2).getByLabelText(/Motivo de rechazo/i), "Referencia no encontrada");
    await user.click(within(dialog2).getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/pagos/2/rechazar");
      expect(post?.body.motivo_rechazo).toBe("Referencia no encontrada");
    });
  });

  test("previsualiza y confirma conciliación bancaria y ejecuta re-conciliación", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_PAGOS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/pagos?tab=conciliacion");

    expect(await screen.findByText("estado_dic.csv", undefined, TIMEOUT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Re-conciliar pendientes" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/finanzas/conciliaciones/reconciliar")).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Cargar estado de cuenta" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    const fileInput = within(dialog).getByLabelText("Archivo de estado de cuenta");
    expect(fileInput.getAttribute("accept")).toContain(".pdf");
    const file = new File(["Nro.;Fecha;Referencia;Crédito\n1;18-12-2026;29374638;1086,43"], "estado.csv", { type: "text/csv" });
    await user.upload(fileInput, file);
    await user.click(within(dialog).getByRole("button", { name: "Previsualizar" }));

    expect(await within(dialog).findByText("Créditos válidos: 1", undefined, TIMEOUT)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Confirmar conciliación" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/finanzas/conciliaciones")).toBe(true);
    });
  });

  test("ignora un movimiento bancario con motivo y lo restaura", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_PAGOS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/pagos?tab=movimientos");

    expect(await screen.findByText("29374638", undefined, TIMEOUT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ignorar" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(dialog).getByLabelText(/Motivo/i), "Depósito no escolar");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/movimientos-bancarios/10/ignorar");
      expect(post?.body.motivo_ignorado).toBe("Depósito no escolar");
    });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await user.click(await screen.findByRole("button", { name: "Restaurar" }, TIMEOUT));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/finanzas/movimientos-bancarios/10/restaurar")).toBe(true);
    });
  });
});
