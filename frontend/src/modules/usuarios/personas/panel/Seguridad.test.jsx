import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../../test/renderRoute";
import { resetAuth, signIn } from "../../../../test/authBackend";
import { serveUsuarios } from "../../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

async function openSeguridadTab(user, url, name) {
  renderRoute(url);
  const dialog = await screen.findByRole("dialog", { name }, TIMEOUT);
  await user.click(within(dialog).getByRole("tab", { name: "Seguridad" }));
  return dialog;
}

describe("UsuarioSeguridadTab (estado de cuenta y sesiones)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("reenvía enlace de activación en cuenta pendiente tras confirmar", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=3", "Carlos Pérez");
    await user.click(within(dialog).getByRole("button", { name: "Reenviar enlace" }));

    const confirm = await screen.findByRole("dialog", { name: "¿Reenviar enlace de activación?" });
    await user.click(within(confirm).getByRole("button", { name: "Reenviar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/usuarios/3/activacion")).toBe(true);
    });
  });

  test("suspende con motivo opcional y luego reactiva la cuenta", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=2", "María Gómez");
    await user.click(within(dialog).getByRole("button", { name: "Suspender" }));

    const confirmSuspend = await screen.findByRole("dialog", { name: "¿Suspender esta cuenta?" });
    await user.type(within(confirmSuspend).getByLabelText("Motivo (opcional)"), "Auditoria trimestral");
    await user.click(within(confirmSuspend).getByRole("button", { name: "Suspender" }));

    await waitFor(() => {
      const call = backend.calls.find((c) => c.method === "POST" && c.path === "/usuarios/2/suspender");
      expect(call?.body).toEqual({ motivo: "Auditoria trimestral" });
    });

    expect(await within(dialog).findByText("Cuenta suspendida")).toBeInTheDocument();

    const reactivarBtn = await within(dialog).findByRole("button", { name: "Reactivar" });
    await user.click(reactivarBtn);
    const confirmReactivate = await screen.findByRole("dialog", { name: "¿Reactivar esta cuenta?" });
    await user.click(within(confirmReactivate).getByRole("button", { name: "Reactivar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/usuarios/2/reactivar")).toBe(true);
    });
    expect(await within(dialog).findByText("Cuenta activa")).toBeInTheDocument();
  });

  test("cierra todas las sesiones de otra persona y oculta la acción para uno mismo", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=2", "María Gómez");
    await user.click(within(dialog).getByRole("button", { name: "Cerrar sesiones" }));

    const confirm = await screen.findByRole("dialog", { name: "¿Cerrar todas sus sesiones?" });
    await user.click(within(confirm).getByRole("button", { name: "Cerrar sesiones" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/usuarios/2/sesiones")).toBe(true);
    });
  });

  test("oculta acciones peligrosas en la propia cuenta del actor", async () => {
    serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=1", "Owner Principal");
    expect(within(dialog).queryByRole("button", { name: "Cerrar sesiones" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Suspender" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Dar de baja" })).not.toBeInTheDocument();
  });

  test("da de baja una cuenta y permite restaurarla", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=2", "María Gómez");
    await user.click(within(dialog).getByRole("button", { name: "Dar de baja" }));

    const confirmBaja = await screen.findByRole("dialog", { name: "¿Dar de baja esta cuenta?" });
    await user.click(within(confirmBaja).getByRole("button", { name: "Dar de baja" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/usuarios/2")).toBe(true);
    });
    expect(await within(dialog).findByText("Cuenta dada de baja")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Cerrar sesiones" })).not.toBeInTheDocument();

    const restaurarBtn = await within(dialog).findByRole("button", { name: "Restaurar" });
    await user.click(restaurarBtn);
    const confirmRestore = await screen.findByRole("dialog", { name: "¿Restaurar esta cuenta?" });
    await user.click(within(confirmRestore).getByRole("button", { name: "Restaurar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/usuarios/2/restaurar")).toBe(true);
    });
    expect(await within(dialog).findByText("Cuenta activa")).toBeInTheDocument();
  });

  test("un no-owner ve aviso de jerarquía y ninguna acción sobre un Owner", async () => {
    serveUsuarios();
    signIn({
      user: { id: 2, name: "María Gómez" },
      permissions: {
        "usuarios.usuario.show": true,
        "usuarios.usuario.create": true,
        "usuarios.usuario.update": true,
        "usuarios.usuario.destroy": true,
      },
      roles: ["admin"],
      is_owner: false,
    });
    const user = userEvent.setup();

    const dialog = await openSeguridadTab(user, "/gedure/usuarios?id=1", "Owner Principal");
    expect(within(dialog).getByText(/Solo otro Owner puede gestionar esta cuenta/)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Suspender" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Dar de baja" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Cerrar sesiones" })).not.toBeInTheDocument();
  });
});
