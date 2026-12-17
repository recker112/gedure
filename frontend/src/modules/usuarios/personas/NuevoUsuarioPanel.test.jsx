import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveUsuarios } from "../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const READ_ONLY_ACCESS = { permissions: { "usuarios.usuario.show": true }, roles: ["admin"] };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

describe("NuevoUsuarioPanel (alta de personas)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("oculta el botón Nuevo usuario si falta usuarios.usuario.create", async () => {
    serveUsuarios();
    signIn(READ_ONLY_ACCESS);
    renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);
    expect(screen.queryByRole("button", { name: "Nuevo usuario" })).not.toBeInTheDocument();
  });

  test("crea un usuario con cédula normalizada, rol y envío de activación, y abre su ficha", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    expect(within(dialog).queryByLabelText("Teléfono")).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Sexo")).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Dirección")).not.toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/^Nombre completo/), "Elena Vargas");
    await user.click(within(dialog).getByRole("checkbox", { name: "Profesor" }));
    await user.type(within(dialog).getByLabelText(/^Cédula/), "V-24.555.666");
    await user.type(within(dialog).getByLabelText(/^Correo electrónico/), "elena@example.com");

    expect(within(dialog).getByRole("checkbox", { name: "Enviar enlace de activación ahora" })).toBeChecked();

    await user.click(within(dialog).getByRole("button", { name: "Crear usuario" }));

    const postCall = await waitFor(() => {
      const found = backend.calls.find((c) => c.method === "POST" && c.path === "/usuarios");
      expect(found).toBeDefined();
      return found;
    });

    expect(postCall.body).toEqual({
      name: "Elena Vargas",
      username: "24555666",
      email: "elena@example.com",
      roles: ["profesor"],
      enviar_activacion: true,
    });

    // Tras crear, abre directamente la ficha de la nueva persona
    expect(await screen.findByRole("dialog", { name: "Elena Vargas" }, TIMEOUT)).toBeInTheDocument();
  });

  test("bloquea el rol Owner y roles fuera de delegación para un no-owner", async () => {
    serveUsuarios();
    signIn({
      permissions: { "usuarios.usuario.show": true, "usuarios.usuario.create": true },
      roles: ["admin"],
      is_owner: false,
    });
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    expect(within(dialog).getByRole("checkbox", { name: "Owner" })).toBeDisabled();
    // No tiene usuarios.usuario.update -> no puede delegar el rol Administración
    expect(within(dialog).getByRole("checkbox", { name: "Administración" })).toBeDisabled();
    // Profesor no tiene permisos extra -> sí puede asignarlo
    expect(within(dialog).getByRole("checkbox", { name: "Profesor" })).not.toBeDisabled();
  });

  test("muestra errores 422 en el campo y pide confirmación al descartar con datos escritos", async () => {
    serveUsuarios({
      "POST /usuarios": {
        status: 422,
        body: {
          status: 422,
          msg: "Revisa los datos",
          errors: { email: ["El correo ya está en uso."] },
        },
      },
    });
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Nuevo usuario" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo usuario" });
    await user.type(within(dialog).getByLabelText(/^Nombre completo/), "Elena Vargas");
    await user.type(within(dialog).getByLabelText(/^Cédula o usuario/), "elena.vargas");
    await user.type(within(dialog).getByLabelText(/^Correo electrónico/), "ocupado@example.com");

    await user.click(within(dialog).getByRole("button", { name: "Crear usuario" }));
    expect(await within(dialog).findByText("El correo ya está en uso.")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cerrar panel" }));
    const confirm = await screen.findByRole("dialog", { name: "¿Descartar el registro?" });
    await user.click(within(confirm).getByRole("button", { name: "Descartar" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Nuevo usuario" })).not.toBeInTheDocument());
  });
});
