import { afterEach, describe, expect, test } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import store from "../../../../store";
import { baseApi } from "../../../../store/services/baseApi";
import { renderRoute } from "../../../../test/renderRoute";
import { resetAuth, signIn } from "../../../../test/authBackend";
import { serveUsuarios } from "../../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const READ_ONLY_ACCESS = { permissions: { "usuarios.usuario.show": true }, roles: ["admin"] };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

describe("UsuarioPanel (lectura y edición con borrador)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("pestañas Acceso (roles + permisos), Seguridad e Historial con cursor", async () => {
    serveUsuarios();
    signIn(READ_ONLY_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=2");

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" }, TIMEOUT);

    await user.click(within(dialog).getByRole("tab", { name: "Acceso" }));
    expect(await within(dialog).findByText("Administración")).toBeInTheDocument();
    expect(within(dialog).getByText("Representante")).toBeInTheDocument();
    expect(within(dialog).getAllByText("Por Administración").length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText("Directo")).toBeInTheDocument();
    expect(within(dialog).getByText(/Directo \(redundante/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("tab", { name: "Seguridad" }));
    expect(within(dialog).getByText("Cuenta activa")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("tab", { name: "Historial" }));
    expect(await within(dialog).findByText("Inició sesión")).toBeInTheDocument();
    expect(within(dialog).getByText("Se agregó el rol Administración")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cargar más" }));
    expect(await within(dialog).findByText("Cuenta creada")).toBeInTheDocument();
  });

  test("edita datos y roles en un solo borrador, envía solo lo cambiado y guarda con SaveBar", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=2");

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" }, TIMEOUT);

    const nameField = within(dialog).getByLabelText(/^Nombre completo/);
    await user.clear(nameField);
    await user.type(nameField, "María Elena Gómez");

    await user.click(within(dialog).getByRole("tab", { name: "Acceso" }));
    await user.click(within(dialog).getByRole("checkbox", { name: "Profesor" }));

    const saveBar = within(dialog).getByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(within(dialog).queryByRole("region", { name: "Cambios pendientes" })).not.toBeInTheDocument());

    const patchCall = backend.calls.find((c) => c.method === "PATCH" && c.path === "/usuarios/2");
    expect(patchCall.body).toEqual({ name: "María Elena Gómez" });

    const rolesCall = backend.calls.find((c) => c.method === "PUT" && c.path === "/usuarios/2/roles");
    expect(rolesCall.body).toEqual({ roles: ["admin", "representante", "profesor"] });

    // No se modificaron permisos directos -> no debe llamar a PUT /permisos
    expect(backend.calls.some((c) => c.method === "PUT" && c.path === "/usuarios/2/permisos")).toBe(false);
  });

  test("muestra errores 422 en el campo y pide confirmación al cerrar con cambios sin guardar", async () => {
    serveUsuarios({
      "PATCH /usuarios/{id}": {
        status: 422,
        body: {
          status: 422,
          msg: "Revisa los datos",
          errors: { email: ["El correo ya está registrado."] },
        },
      },
    });
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=2");

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" }, TIMEOUT);
    const emailField = within(dialog).getByLabelText(/^Correo electrónico/);
    await user.clear(emailField);
    await user.type(emailField, "ocupado@example.com");

    await user.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(await within(dialog).findByText("El correo ya está registrado.")).toBeInTheDocument();

    // Intentar cerrar con cambios -> ConfirmDialog
    await user.click(within(dialog).getByRole("button", { name: "Cerrar ficha" }));
    const confirm = await screen.findByRole("dialog", { name: "¿Descartar los cambios?" });
    await user.click(within(confirm).getByRole("button", { name: "Descartar" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "María Gómez" })).not.toBeInTheDocument());
  });

  test("cuenta dada de baja se abre en solo lectura incluso para Owner", async () => {
    serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    renderRoute("/gedure/usuarios?id=5");

    const dialog = await screen.findByRole("dialog", { name: "Pedro Salas" }, TIMEOUT);
    expect(within(dialog).getByText("Las cuentas dadas de baja son de solo lectura")).toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/^Nombre completo/)).not.toBeInTheDocument();
  });

  test("cuenta Owner muestra aviso de acceso total en la pestaña Acceso", async () => {
    serveUsuarios();
    signIn(READ_ONLY_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=1");

    const dialog = await screen.findByRole("dialog", { name: "Owner Principal" }, TIMEOUT);
    await user.click(within(dialog).getByRole("tab", { name: "Acceso" }));
    expect(within(dialog).getByText("Acceso total como Owner")).toBeInTheDocument();
  });

  test("cuenta suspendida muestra su motivo y autor en Seguridad", async () => {
    serveUsuarios();
    signIn(READ_ONLY_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=4");

    const dialog = await screen.findByRole("dialog", { name: "Lucía Rojas" }, TIMEOUT);
    await user.click(within(dialog).getByRole("tab", { name: "Seguridad" }));
    expect(within(dialog).getByText("Cuenta suspendida")).toBeInTheDocument();
    expect(within(dialog).getByText(/Revisión administrativa/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Owner Principal/)).toBeInTheDocument();
  });

  test("muestra estado de no encontrada ante 404 en ?id=", async () => {
    serveUsuarios();
    signIn(READ_ONLY_ACCESS);
    renderRoute("/gedure/usuarios?id=999");

    const dialog = await screen.findByRole("dialog", { name: "Persona no encontrada" }, TIMEOUT);
    expect(within(dialog).getByText("No se encontró esta persona")).toBeInTheDocument();
  });

  test("refresco remoto actualiza campos si el formulario está limpio y respeta borradores sucios", async () => {
    let estado = "pendiente";
    let telefono = "";

    serveUsuarios({
      "GET /usuarios/{id}": ({ path }) => ({
        body: {
          status: 200,
          data: {
            id: Number.parseInt(path.split("/")[2], 10),
            name: "Cuenta Pendiente",
            username: "25999000",
            email: "pendiente@example.com",
            telefono: telefono || null,
            sexo: null,
            direccion: null,
            estado,
            roles: ["representante"],
            direct_permissions: [],
            estudiantes_count: 0,
          },
        },
      }),
    });
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=7");

    const dialog = await screen.findByRole("dialog", { name: "Cuenta Pendiente" }, TIMEOUT);
    expect(within(dialog).getByText("Pendiente")).toBeInTheDocument();
    const phoneField = within(dialog).getByLabelText(/^Teléfono/);
    expect(phoneField).toHaveValue("");

    // Refresco en segundo plano con formulario limpio: actualiza estado y teléfono
    estado = "activo";
    telefono = "0412-1112233";
    act(() => {
      store.dispatch(baseApi.util.invalidateTags([{ type: "Usuario", id: 7 }]));
    });

    expect(await within(dialog).findByText("Activo", {}, TIMEOUT)).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByLabelText(/^Teléfono/)).toHaveValue("0412-1112233"), TIMEOUT);

    // Con borrador sucio: otro refresco remoto no sobrescribe lo escrito por el admin
    const editedPhone = within(dialog).getByLabelText(/^Teléfono/);
    await user.clear(editedPhone);
    await user.type(editedPhone, "0414-9998877");
    telefono = "0424-0001111";
    act(() => {
      store.dispatch(baseApi.util.invalidateTags([{ type: "Usuario", id: 7 }]));
    });

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(within(dialog).getByLabelText(/^Teléfono/)).toHaveValue("0414-9998877");
  });
});
