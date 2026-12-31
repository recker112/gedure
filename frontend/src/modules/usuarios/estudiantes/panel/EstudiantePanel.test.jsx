import { afterEach, describe, expect, test } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../../test/renderRoute";
import { resetAuth, signIn } from "../../../../test/authBackend";
import { serveUsuarios } from "../../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

describe("EstudiantePanel y vínculos", () => {
  afterEach(() => {
    resetAuth();
  });

  test("crea un estudiante normalizando la cédula y abre su ficha", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios/estudiantes");

    await screen.findByText("Sofía Ramírez", {}, TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Nuevo estudiante" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo estudiante" });
    const cedulaInput = within(dialog).getByLabelText(/^Cédula o cédula escolar/);
    expect(cedulaInput).toBeRequired();
    expect(within(dialog).getByLabelText(/^Dirección/)).not.toBeRequired();
    await user.type(cedulaInput, "V-114.234.567.890");
    await user.type(within(dialog).getByLabelText(/^Nombres/), "Camila");
    await user.type(within(dialog).getByLabelText(/^Apellidos/), "Salazar");
    const birthGroup = within(dialog).getByRole("group", { name: /^Fecha de nacimiento/ });
    fireEvent.change(birthGroup.parentElement.querySelector("input"), { target: { value: "12/04/2015" } });
    await user.click(within(dialog).getByLabelText(/^Sexo/));
    await user.click(await screen.findByRole("option", { name: "Femenino" }));

    await user.click(within(dialog).getByRole("button", { name: "Registrar estudiante" }));

    const postCall = await waitFor(() => {
      const found = backend.calls.find((c) => c.method === "POST" && c.path === "/estudiantes");
      expect(found).toBeDefined();
      return found;
    });
    expect(postCall.body).toMatchObject({
      nacionalidad: "V",
      cedula: "114234567890",
      nombres: "Camila",
      apellidos: "Salazar",
      fecha_nacimiento: "2015-04-12",
      sexo: "F",
    });

    expect(await screen.findByRole("dialog", { name: "Camila Salazar" }, TIMEOUT)).toBeInTheDocument();
  });

  test("edita solo los campos cambiados con SaveBar y permite vincular/desvincular representante", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios/estudiantes?id=10");

    const dialog = await screen.findByRole("dialog", { name: "Sofía Ramírez" }, TIMEOUT);
    const nombresInput = within(dialog).getByLabelText(/^Nombres/);
    await user.clear(nombresInput);
    await user.type(nombresInput, "Sofía Elena");

    const saveBar = within(dialog).getByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      const patchCall = backend.calls.find((c) => c.method === "PATCH" && c.path === "/estudiantes/10");
      expect(patchCall?.body).toEqual({ nombres: "Sofía Elena" });
    });

    // Pestaña Representantes -> vincular a Lucía Rojas (id=4, representante)
    await user.click(within(dialog).getByRole("tab", { name: /Representantes/ }));
    expect(within(dialog).getByText("María Gómez")).toBeInTheDocument();
    expect(dialog.querySelector("form form")).toBeNull();

    const searchInput = within(dialog).getByLabelText(/^Buscar representante/);
    await user.click(searchInput);
    const option = await screen.findByRole("option", { name: /Lucía Rojas/ });
    await user.click(option);
    expect(searchInput).toHaveValue("Lucía Rojas (19876543)");
    await user.click(within(dialog).getByRole("button", { name: "Vincular" }));

    await waitFor(() => {
      const linkCall = backend.calls.find((c) => c.method === "POST" && c.path === "/estudiantes/10/representantes");
      expect(linkCall?.body).toMatchObject({ user_id: 4, parentesco: "madre", principal: false });
    });
    expect(await within(dialog).findByText("Lucía Rojas")).toBeInTheDocument();

    // Desvincular a Lucía Rojas
    await user.click(within(dialog).getByRole("button", { name: "Desvincular a Lucía Rojas" }));
    const confirm = await screen.findByRole("dialog", { name: "¿Desvincular representante?" });
    await user.click(within(confirm).getByRole("button", { name: "Desvincular" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/estudiantes/10/representantes/4")).toBe(true);
    });
  });

  test("en UsuarioPanel muestra la pestaña Estudiantes para un representante y permite vincular un estudiante", async () => {
    const backend = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=2");

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" }, TIMEOUT);
    await user.click(within(dialog).getByRole("tab", { name: "Estudiantes" }));

    expect(await within(dialog).findByText("Sofía Ramírez")).toBeInTheDocument();
    expect(dialog.querySelector("form form")).toBeNull();

    const searchInput = within(dialog).getByLabelText(/^Buscar estudiante/);
    await user.click(searchInput);
    const option = await screen.findByRole("option", { name: /Mateo Castro/ });
    await user.click(option);
    expect(searchInput).toHaveValue("Mateo Castro (V-32999888)");
    await user.click(within(dialog).getByRole("button", { name: "Vincular" }));

    await waitFor(() => {
      const linkCall = backend.calls.find((c) => c.method === "POST" && c.path === "/estudiantes/11/representantes");
      expect(linkCall?.body).toMatchObject({ user_id: 2 });
    });
    expect(await within(dialog).findByText("Mateo Castro")).toBeInTheDocument();
  });
});
