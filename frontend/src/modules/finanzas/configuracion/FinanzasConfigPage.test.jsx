import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveFinanzas } from "../test/finanzasBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_FINANZAS = {
  permissions: {
    "finanzas.tasa.update": true,
    "finanzas.configuracion.update": true,
    "finanzas.concepto.update": true,
    "academico.plan.show": true,
  },
  roles: ["admin"],
};

describe("FinanzasConfigPage (/gedure/finanzas/configuracion)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos redirige a /gedure/no-perm", async () => {
    serveFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/finanzas/configuracion");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra tasa vigente e historial, sincroniza con BCV y registra tasa manual", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_FINANZAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/configuracion");

    await screen.findByRole("heading", { level: 1, name: "Configuración y BCV" }, TIMEOUT);
    expect(await screen.findByText("Bs. 947.4028 / USD", undefined, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sincronizar con BCV" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST" && c.path === "/finanzas/tasas/sincronizar")).toBe(true);
    });
    expect(await screen.findByText("Bs. 950.1234 / USD", undefined, TIMEOUT)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tasa \(Bs\. por USD\)/i), "955.25");
    await user.click(screen.getByRole("button", { name: "Guardar tasa" }));

    await waitFor(() => {
      const postTasa = calls.find((c) => c.method === "POST" && c.path === "/finanzas/tasas");
      expect(postTasa).toBeDefined();
      expect(postTasa.body.tasa).toBe("955.25");
    });
  });

  test("carga política financiera, activa generación mensual, selecciona meses y guarda", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_FINANZAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/configuracion?tab=politica");

    await screen.findByText("Cobros y generación automática mensual", undefined, TIMEOUT);

    await user.click(screen.getByLabelText("Activar generación automática mensual de deudas"));
    await user.click(screen.getByRole("button", { name: "Septiembre" }));
    await user.click(screen.getByRole("button", { name: "Octubre" }));

    const graciaInput = screen.getByLabelText(/Días de gracia antes de mora/i);
    await user.clear(graciaInput);
    await user.type(graciaInput, "0");

    await user.click(screen.getByRole("button", { name: "Guardar configuración" }));

    await waitFor(() => {
      const putCfg = calls.find((c) => c.method === "PUT" && c.path === "/finanzas/configuracion");
      expect(putCfg).toBeDefined();
      expect(putCfg.body.generacion_mensual_activa).toBe(true);
      expect(putCfg.body.meses_generacion).toEqual([9, 10]);
      expect(putCfg.body.dias_gracia_mora).toBe(0);
    });
  });

  test("lista conceptos, crea uno nuevo y desactiva uno existente", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_FINANZAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/configuracion?tab=conceptos");

    expect(await screen.findByText("Mensualidad Primaria", undefined, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Nuevo concepto" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(dialog).getByLabelText(/Nombre del concepto/i), "Carnet escolar");
    await user.type(within(dialog).getByLabelText(/^Monto/i), "5.00");
    await user.click(within(dialog).getByRole("button", { name: "Crear concepto" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/conceptos");
      expect(post).toBeDefined();
      expect(post.body.nombre).toBe("Carnet escolar");
      expect(post.body.monto).toBe("5.00");
    });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(await screen.findByRole("button", { name: "Desactivar Mensualidad Primaria" }, TIMEOUT));
    await waitFor(() => {
      const put = calls.find((c) => c.method === "PUT" && c.path === "/finanzas/conceptos/1");
      expect(put).toBeDefined();
      expect(put.body.activo).toBe(false);
    });
  });

  test("muestra errores 422 de la API en los campos de ConceptoDialog y mantiene el panel abierto", async () => {
    serveFinanzas({
      "POST /finanzas/conceptos": () => ({
        status: 422,
        body: {
          message: "The given data was invalid.",
          errors: { monto: ["El monto debe ser mayor a cero."] },
        },
      }),
    });
    signIn(ADMIN_FINANZAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/configuracion?tab=conceptos");

    expect(await screen.findByText("Mensualidad Primaria", undefined, TIMEOUT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nuevo concepto" }));

    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(dialog).getByLabelText(/Nombre del concepto/i), "Carnet escolar");
    await user.type(within(dialog).getByLabelText(/^Monto/i), "0");
    await user.click(within(dialog).getByRole("button", { name: "Crear concepto" }));

    expect(await within(dialog).findByText("El monto debe ser mayor a cero.", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("guarda parámetros de conciliación en Política y gestiona pestaña Cuentas bancarias", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_FINANZAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas/configuracion?tab=politica");
    await screen.findByText("Conciliación y acreditación de pagos", undefined, TIMEOUT);
    await user.click(screen.getByLabelText("Aplicar automáticamente pagos verificados a deudas abiertas por defecto"));
    await user.click(screen.getByRole("button", { name: "Guardar configuración" }));

    await waitFor(() => {
      const putCfg = calls.find((c) => c.method === "PUT" && c.path === "/finanzas/configuracion");
      expect(putCfg?.body.auto_aplicar_pagos_verificados).toBe(true);
    });

    await user.click(screen.getByRole("tab", { name: "Cuentas bancarias" }));
    expect(await screen.findByText(/Banco Bicentenario del Pueblo/, undefined, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Nueva cuenta bancaria" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await user.type(within(dialog).getByLabelText(/Titular de la cuenta/i), "U.E.P. La Candelaria");
    await user.type(within(dialog).getByLabelText(/RIF \/ Documento del titular/i), "J-12345678-9");
    await user.type(within(dialog).getByLabelText(/Número de cuenta/i), "01020001230000999999");
    await user.click(within(dialog).getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/cuentas-bancarias");
      expect(post?.body.banco_codigo).toBe("0102");
      expect(post?.body.parser_formato).toBe("bdv");
      expect(post?.body.numero_cuenta).toBe("01020001230000999999");
    });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const [firstToggle] = await screen.findAllByRole("button", { name: "Desactivar Banco Bicentenario del Pueblo (BDT)" }, TIMEOUT);
    await user.click(firstToggle);
    await waitFor(() => {
      const put = calls.find((c) => c.method === "PUT" && c.path === "/finanzas/cuentas-bancarias/1");
      expect(put?.body.activa).toBe(false);
    });
  });
});
