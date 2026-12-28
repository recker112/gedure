import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveFinanzas } from "../test/finanzasBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_DEUDAS = {
  permissions: {
    "finanzas.deuda.show": true,
    "finanzas.deuda.create": true,
    "finanzas.deuda.update": true,
    "academico.periodo.show": true,
    "academico.plan.show": true,
    "academico.seccion.show": true,
    "usuarios.estudiante.show": true,
  },
  roles: ["admin"],
};

describe("DeudasYLotesPage (/gedure/finanzas)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permisos redirige a /gedure/no-perm", async () => {
    serveFinanzas();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/finanzas");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra resumen de cartera, lista deudas y filtra solo vencidas", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_DEUDAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas");

    await screen.findByRole("heading", { level: 1, name: "Deudas y lotes" }, TIMEOUT);
    expect(await screen.findByText("$45.00", undefined, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("$80.00")).toBeInTheDocument();
    expect(screen.getByText("Bs. 947.4028 / USD")).toBeInTheDocument();
    expect(screen.getAllByText("Mensualidad Octubre 2026").length).toBeGreaterThan(0);

    await user.click(screen.getByLabelText("Solo vencidas"));

    await waitFor(() => {
      const filtered = calls.filter((c) => c.path === "/finanzas/deudas" && c.search?.get("vencidas") === "true");
      expect(filtered.length).toBeGreaterThan(0);
    }, TIMEOUT);
  });

  test("crea una deuda individual desde el diálogo", async () => {
    const { calls } = serveFinanzas({
      "GET /finanzas/representantes": ({ search }) => ({
        body: {
          status: 200,
          data: [{ id: 70, name: "Ana Pérez", username: "15000111" }].filter((rep) =>
            `${rep.name} ${rep.username}`.toLowerCase().includes((search.get("q") ?? "").toLowerCase()),
          ),
        },
      }),
    });
    signIn(ADMIN_DEUDAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas");
    await screen.findByRole("heading", { level: 1, name: "Deudas y lotes" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Nueva deuda" }));
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    expect(within(dialog).queryByLabelText(/Periodo escolar/i)).not.toBeInTheDocument();

    const representante = within(dialog).getByLabelText(/Representante responsable/i);
    await user.type(representante, "Ana");
    await user.click(await screen.findByRole("option", { name: "Ana Pérez · 15000111" }, TIMEOUT));
    await user.type(within(dialog).getByLabelText(/Descripción/i), "Laboratorio de Informática");
    await user.type(within(dialog).getByLabelText(/^Monto/i), "15.00");
    await user.click(within(dialog).getByRole("button", { name: "Crear deuda" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/deudas");
      expect(post?.body).toMatchObject({
        representante_id: 70,
        descripcion: "Laboratorio de Informática",
        monto: "15.00",
        moneda: "USD",
      });
      expect(post?.body).not.toHaveProperty("periodo_escolar_id");
    }, TIMEOUT);
    expect(calls.some((c) => c.method === "GET" && c.path === "/finanzas/representantes" && c.search.get("q") === "Ana")).toBe(true);

    expect((await screen.findAllByText("Laboratorio de Informática", undefined, TIMEOUT)).length).toBeGreaterThan(0);
  });

  test("registra abono, exonera y anula con advertencia de devolución", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_DEUDAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas");
    await screen.findAllByText("Mensualidad Octubre 2026", undefined, TIMEOUT);

    const botonesDetalle = screen.getAllByRole("button", { name: "Ver detalle" });
    await user.click(botonesDetalle[0]);

    let dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    await within(dialog).findByText("$25.00", undefined, TIMEOUT);

    await user.click(within(dialog).getByRole("button", { name: "Registrar abono" }));
    const montoInput = within(dialog).getByLabelText(/Monto recibido/i);
    await user.clear(montoInput);
    await user.type(montoInput, "10.00");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar abono" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/deudas/1/abonos");
      expect(post?.body).toMatchObject({ origen: "taquilla", monto: "10.00" });
    }, TIMEOUT);

    await user.click(within(dialog).getByRole("button", { name: "Anular" }));
    expect(within(dialog).getByText(/se devolverá automáticamente al monedero/i)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Motivo de anulación/i), "Duplicada por error");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar anulación" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/deudas/1/anular");
      expect(post?.body).toMatchObject({ motivo: "Duplicada por error" });
    }, TIMEOUT);

    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), TIMEOUT);

    const nextDetalle = screen.getAllByRole("button", { name: "Ver detalle" });
    await user.click(nextDetalle[nextDetalle.length - 1]);
    dialog = await screen.findByRole("dialog", undefined, TIMEOUT);

    await user.click(within(dialog).getByRole("button", { name: "Exonerar" }));
    await user.type(within(dialog).getByLabelText(/Motivo de exoneración/i), "Beca aprobada");
    await user.click(within(dialog).getByRole("button", { name: "Confirmar exoneración" }));

    await waitFor(() => {
      const post = calls.find((c) => c.method === "POST" && c.path === "/finanzas/deudas/2/exonerar");
      expect(post?.body).toMatchObject({ motivo: "Beca aprobada" });
    }, TIMEOUT);
  });

  test("pestaña de lotes: previsualización obligatoria, encolado e incidencias", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_DEUDAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas?tab=lotes");
    await screen.findByRole("heading", { level: 1, name: "Deudas y lotes" }, TIMEOUT);
    expect((await screen.findAllByText("Mensualidad Noviembre 2026", undefined, TIMEOUT)).length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole("button", { name: /Incidencias/i })[0]);
    let dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    expect(within(dialog).getByText("Carlos Mora")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Generar lote manual" }));
    dialog = await screen.findByRole("dialog", undefined, TIMEOUT);

    await user.type(within(dialog).getByLabelText(/Descripción/i), "Mensualidad Diciembre 2026");
    await user.type(within(dialog).getByLabelText(/Monto unitario/i), "20.00");
    await user.click(within(dialog).getByRole("button", { name: "Previsualizar lote" }));

    await screen.findByText("Previsualización del lote", undefined, TIMEOUT);
    expect(within(dialog).getByText("$200.00")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Confirmar y encolar lote" }));

    await waitFor(() => {
      const previewCall = calls.find((c) => c.method === "POST" && c.path === "/finanzas/lotes/previsualizar");
      const storeCall = calls.find((c) => c.method === "POST" && c.path === "/finanzas/lotes");
      expect(previewCall).toBeTruthy();
      expect(storeCall?.body).toMatchObject({
        descripcion: "Mensualidad Diciembre 2026",
        monto: "20.00",
        periodo_escolar_id: 1,
      });
    }, TIMEOUT);

    expect(await screen.findByRole("status", undefined, TIMEOUT)).toHaveTextContent("Mensualidad Diciembre 2026");

    expect(screen.getAllByText(/5 \/ 8 pagadas/i).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("link", { name: "Ver deudas" })[0]);
    expect(await screen.findByText("Lote: Mensualidad Noviembre 2026", undefined, TIMEOUT)).toBeInTheDocument();
  });

  test("vista agrupada por estudiante expande meses cronológicos y abre el detalle", async () => {
    const { calls } = serveFinanzas();
    signIn(ADMIN_DEUDAS);
    const user = userEvent.setup();

    renderRoute("/gedure/finanzas");
    await screen.findByRole("heading", { level: 1, name: "Deudas y lotes" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Por estudiante" }));

    await waitFor(() => {
      expect(calls.some((c) => c.path === "/finanzas/deudas/por-estudiante" && c.search?.get("estado") === "abiertas")).toBe(true);
    }, TIMEOUT);

    expect((await screen.findAllByText("Sofía Pérez", undefined, TIMEOUT)).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: "Ver meses" })[0]);
    expect((await screen.findAllByText("Mensualidad Octubre 2026", undefined, TIMEOUT)).length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole("button", { name: "Ver detalle" })[0]);
    const dialog = await screen.findByRole("dialog", undefined, TIMEOUT);
    expect(await within(dialog).findByText("Detalle de la deuda", undefined, TIMEOUT)).toBeInTheDocument();
  });
});
