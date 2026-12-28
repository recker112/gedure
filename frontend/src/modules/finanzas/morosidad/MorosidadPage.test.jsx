import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveFinanzas } from "../test/finanzasBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_MOROSIDAD = {
  permissions: {
    "finanzas.deuda.show": true,
    "finanzas.deuda.update": true,
  },
  roles: ["admin"],
};

describe("MorosidadPage (/gedure/finanzas/morosidad)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos redirige a /gedure/no-perm", async () => {
    serveFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/finanzas/morosidad");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra política, otorga exención temporal y luego la revoca", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_MOROSIDAD);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/morosidad");

    await screen.findByRole("heading", { level: 1, name: "Morosidad" }, TIMEOUT);
    expect(await screen.findByText(/Retención automática:/i, undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getAllByText("Sofía Pérez").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Retenida").length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole("button", { name: "Otorgar exención" })[0]);
    let dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(dialog).getByLabelText(/Motivo o convenio de pago/i), "Acuerdo de pago mensual");
    await user.click(within(dialog).getByRole("button", { name: "Guardar exención" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/exenciones");
      expect(post?.body).toMatchObject({
        estudiante_id: 50,
        hasta_fecha: null,
        motivo: "Acuerdo de pago mensual",
      });
    }, TIMEOUT);

    expect((await screen.findAllByText("Exenta", undefined, TIMEOUT)).length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), TIMEOUT);

    const revocarBtns = await screen.findAllByRole("button", { name: "Revocar exención" }, TIMEOUT);
    await user.click(revocarBtns[0]);
    dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.click(within(dialog).getByRole("button", { name: "Revocar exención" }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "DELETE" && c.path === "/finanzas/exenciones/300")).toBe(true);
    }, TIMEOUT);

    expect((await screen.findAllByText("Retenida", undefined, TIMEOUT)).length).toBeGreaterThan(0);
  });
});
