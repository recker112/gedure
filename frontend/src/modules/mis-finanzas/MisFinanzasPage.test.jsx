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
    "mis-finanzas.pago.create": true,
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
    expect(await screen.findByText("Mensualidad Mayo 2026", undefined, TIMEOUT)).toBeInTheDocument();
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
    expect(await screen.findByText("Mensualidad Mayo 2026", undefined, TIMEOUT)).toBeInTheDocument();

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

  test("pestaña Pagos muestra cuentas BDV, historial con estado verificado y rechazado, reporta con comprobante y cancela", async () => {
    const { calls } = serveMisFinanzas({ autoAplicarDefault: false });
    signIn(REP_USER);
    const user = userEvent.setup();

    renderRoute("/gedure/mis-finanzas?tab=pagos");

    expect(await screen.findByText(/Datos bancarios del plantel/i, undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText(/0102 · Banco de Venezuela/)).toBeInTheDocument();
    expect(await screen.findByText(/Ref\. 44556677/, undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText(/Acreditado: \$20\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Motivo de rechazo: Referencia no encontrada/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reportar pago" }));
    const panel = await screen.findByRole("dialog", undefined, TIMEOUT);

    await user.click(within(panel).getByLabelText(/Banco de origen/i));
    await user.click(await screen.findByRole("option", { name: /0191 · Banco Nacional de Crédito/i }, TIMEOUT));

    await user.type(within(panel).getByLabelText(/Referencia/i), "77889900");
    await user.type(within(panel).getByLabelText(/Monto pagado/i), "18948.06");
    expect(await within(panel).findByText(/Equivalente estimado hoy: ≈ \$20\.00/i, undefined, TIMEOUT)).toBeInTheDocument();

    const file = new File(["fake-pdf"], "recibo.pdf", { type: "application/pdf" });
    await user.upload(within(panel).getByLabelText("Comprobante de pago"), file);

    const autoSwitch = within(panel).getByLabelText(/Aplicar automáticamente a mis deudas abiertas/i);
    expect(autoSwitch).not.toBeChecked();
    await user.click(autoSwitch);
    expect(autoSwitch).toBeChecked();

    await user.click(within(panel).getByRole("button", { name: "Reportar pago" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/mis-finanzas/pagos");
      expect(post).toBeTruthy();
      expect(post.body).toBeInstanceOf(FormData);
      expect(post.body.get("referencia")).toBe("77889900");
      expect(post.body.get("banco_origen_codigo")).toBe("0191");
      expect(post.body.get("auto_aplicar_deudas")).toBe("1");
      expect(post.body.get("comprobante")?.name).toBe("recibo.pdf");
    }, TIMEOUT);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), TIMEOUT);
    expect(await screen.findByText(/Ref\. 77889900/, undefined, TIMEOUT)).toBeInTheDocument();

    const cancelBtns = screen.getAllByRole("button", { name: "Cancelar reporte" });
    await user.click(cancelBtns[0]);
    const confirm = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(confirm).getByRole("button", { name: "Sí, cancelar reporte" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/mis-finanzas/pagos/20/cancelar")).toBe(true);
    }, TIMEOUT);
  });

  test("sin permiso mis-finanzas.pago.create oculta Reportar pago y permite consultar el historial", async () => {
    serveMisFinanzas();
    signIn({
      permissions: { "mis-finanzas.cuenta.show": true },
      roles: ["representante"],
      user: { id: 5, name: "Elena Ramírez", tiene_finanzas: true },
    });

    renderRoute("/gedure/mis-finanzas?tab=pagos");

    expect(await screen.findByText(/Datos bancarios del plantel/i, undefined, TIMEOUT)).toBeInTheDocument();
    expect(await screen.findByText(/Ref\. 44556677/, undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reportar pago" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar reporte" })).not.toBeInTheDocument();
  });
});
