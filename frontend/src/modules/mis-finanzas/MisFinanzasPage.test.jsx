import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../test/renderRoute";
import { resetAuth, signIn } from "../../test/authBackend";
import { serveMisFinanzas } from "./test/misFinanzasBackend";

const TIMEOUT = { timeout: 8000 };

const REP_USER = {
  permissions: {
    "mis-finanzas.cuenta.show": true,
    "mis-finanzas.monedero.transferir": true,
  },
  roles: ["representante"],
  user: { id: 5, name: "Elena Ramírez", tiene_finanzas: true },
};

describe("MisFinanzasPage (/gedure/mis-finanzas)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permiso redirige a /gedure/no-perm", async () => {
    serveMisFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/mis-finanzas");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra resumen, separa Por pagar de Historial y paga una deuda con monedero", async () => {
    const { calls } = serveMisFinanzas({ permitirTransferencia: false });
    signIn(REP_USER);
    const user = userEvent.setup();

    renderRoute("/gedure/mis-finanzas");

    await screen.findByRole("heading", { level: 1, name: "Mis finanzas" }, TIMEOUT);
    expect(await screen.findByText("$50.00", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText(/tasa oficial del BCV del día/i)).toBeInTheDocument();
    expect(screen.getByText(/Boletas y calificaciones retenidas por morosidad/i)).toBeInTheDocument();
    expect(screen.getByText("Mensualidad Mayo 2026")).toBeInTheDocument();
    expect(screen.getByText("Mensualidad Julio 2026")).toBeInTheDocument();
    expect(screen.queryByText("Mensualidad Abril 2026")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Pagar con monedero" })[0]);
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(dialog).getByRole("button", { name: "Confirmar pago" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/mis-finanzas/deudas/1/pagar");
      expect(post?.body).toMatchObject({ monto: "20.00" });
    }, TIMEOUT);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Historial" }));
    expect(await screen.findByText("Mensualidad Abril 2026", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Mensualidad Mayo 2026")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Monedero y movimientos" }));
    expect(await screen.findByText(/Recibido: Bs\. 47370\.14/i, undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Transferir saldo" })).not.toBeInTheDocument();
  });

  test("con transferencias habilitadas busca por cédula exacta y transfiere saldo", async () => {
    const { calls } = serveMisFinanzas({ permitirTransferencia: true });
    signIn(REP_USER);
    const user = userEvent.setup();

    renderRoute("/gedure/mis-finanzas?tab=movimientos");
    await screen.findByRole("heading", { level: 1, name: "Mis finanzas" }, TIMEOUT);

    await user.click(await screen.findByRole("button", { name: "Transferir saldo" }, TIMEOUT));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);

    await user.type(within(dialog).getByLabelText(/Cédula o usuario exacto/i), "V-29111222");
    await user.click(within(dialog).getByRole("button", { name: "Buscar" }));
    expect(await within(dialog).findByText("Elena Mora", undefined, TIMEOUT)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Monto a transferir/i), "10.00");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar transferencia" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/mis-finanzas/transferencias");
      expect(post?.body).toMatchObject({ destino_user_id: 99, monto: "10.00" });
    }, TIMEOUT);
  });

  test("en el inicio del panel oculta Mis finanzas si tiene_finanzas es false y lo muestra para owner cuando es true", async () => {
    serveMisFinanzas();
    signIn({
      is_owner: true,
      permissions: {},
      roles: ["owner"],
      user: { id: 1, name: "Owner Prueba", tiene_finanzas: false },
    });
    const first = renderRoute("/gedure");

    await screen.findByRole("heading", { name: /Hola, Owner/i }, TIMEOUT);
    expect(screen.queryByRole("link", { name: /Mis finanzas/i })).not.toBeInTheDocument();
    first.unmount();
    resetAuth();

    serveMisFinanzas();
    signIn({
      is_owner: true,
      permissions: {},
      roles: ["owner"],
      user: { id: 1, name: "Owner Prueba", tiene_finanzas: true },
    });
    renderRoute("/gedure");

    await screen.findByRole("heading", { name: /Hola, Owner/i }, TIMEOUT);
    expect(screen.getAllByRole("link", { name: /Mis finanzas/i }).length).toBeGreaterThanOrEqual(1);
  });
});
