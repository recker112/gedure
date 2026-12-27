import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveFinanzas } from "../test/finanzasBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_MONEDEROS = {
  permissions: {
    "finanzas.monedero.show": true,
    "finanzas.monedero.update": true,
    "finanzas.monedero.transferir": true,
  },
  roles: ["admin"],
};

describe("MonederosPage (/gedure/finanzas/monederos)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos redirige a /gedure/no-perm", async () => {
    serveFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/finanzas/monederos");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("lista cuentas con ?search, muestra movimientos con snapshot BCV y registra ajuste en VES", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_MONEDEROS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/monederos?search=15000111");

    await screen.findByRole("heading", { level: 1, name: "Monederos" }, TIMEOUT);
    expect((await screen.findAllByText("Ana Pérez", undefined, TIMEOUT)).length).toBeGreaterThan(0);
    expect(screen.queryByText("Luis Gómez")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Ver movimientos" })[0]);
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);

    expect(await within(dialog).findByText("$120.00", undefined, TIMEOUT)).toBeInTheDocument();
    expect(within(dialog).getByText(/Recibido: Bs\. 18948\.06/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Tasa BCV: Bs\. 947\.4028 \/ USD/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Ajuste manual" }));
    await user.click(within(dialog).getByRole("combobox", { name: /Moneda recibida/i }));
    await user.click(await screen.findByRole("option", { name: /Bolívar \(VES\)/i }, TIMEOUT));
    await user.type(within(dialog).getByLabelText(/Monto recibido \(Bs\.\)/i), "9474.03");
    await user.type(within(dialog).getByLabelText(/Descripción/i), "Pago móvil verificado");
    await user.click(within(dialog).getByRole("button", { name: "Registrar ajuste" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/monederos/70/ajuste");
      expect(post?.body).toMatchObject({
        direccion: "credito",
        moneda_recibida: "VES",
        monto_recibido: "9474.03",
        descripcion: "Pago móvil verificado",
        auto_aplicar_deudas: true,
      });
    }, TIMEOUT);
  });

  test("permite transferir saldo entre dos cuentas", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_MONEDEROS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/monederos");
    await screen.findByRole("heading", { level: 1, name: "Monederos" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Transferir saldo" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);

    const origenInput = within(dialog).getByLabelText(/Cuenta origen/i);
    await user.click(origenInput);
    await user.click(await screen.findByRole("option", { name: /Ana Pérez/i }, TIMEOUT));

    const destinoInput = within(dialog).getByLabelText(/Cuenta destino/i);
    await user.click(destinoInput);
    await user.click(await screen.findByRole("option", { name: /Luis Gómez/i }, TIMEOUT));

    await user.type(within(dialog).getByLabelText(/Monto a transferir/i), "15.00");
    await user.type(within(dialog).getByLabelText(/Descripción/i), "Traspaso entre hermanos");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar transferencia" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/monederos/transferir");
      expect(post?.body).toMatchObject({
        origen_user_id: 70,
        destino_user_id: 71,
        monto: "15.00",
        descripcion: "Traspaso entre hermanos",
      });
    }, TIMEOUT);
  });
});
