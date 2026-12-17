import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PermissionEditor from "./PermissionEditor";
import { PERMISOS_CATALOG, ROLES_CATALOG } from "../test/usuariosBackend";

const catalog = {
  roles: ROLES_CATALOG,
  rolesByName: Object.fromEntries(ROLES_CATALOG.map((r) => [r.name, r])),
  permisos: {
    groups: PERMISOS_CATALOG,
    byModule: Object.fromEntries(PERMISOS_CATALOG.map((g) => [g.modulo, g.permissions])),
    all: PERMISOS_CATALOG.flatMap((g) => g.permissions),
  },
};

describe("PermissionEditor", () => {
  test("muestra estados (por rol bloqueado, directo, redundante) y respeta grantLock", async () => {
    const onToggleDirect = vi.fn();
    const user = userEvent.setup();

    render(
      <PermissionEditor
        roles={["admin"]}
        directPermissions={["usuarios.rol.update", "usuarios.usuario.show"]}
        catalog={catalog}
        readOnly={false}
        grantLock={{ canGrantPermission: (p) => p !== "usuarios.usuario.destroy" }}
        onToggleDirect={onToggleDirect}
      />,
    );

    // Por rol puro -> marcado y deshabilitado
    const inheritedCheckbox = screen.getByRole("checkbox", { name: /usuarios\.usuario\.create/ });
    expect(inheritedCheckbox).toBeChecked();
    expect(inheritedCheckbox).toBeDisabled();

    // Directo -> marcado y conmutable
    const directCheckbox = screen.getByRole("checkbox", { name: /usuarios\.rol\.update/ });
    expect(directCheckbox).toBeChecked();
    expect(directCheckbox).toBeEnabled();
    await user.click(directCheckbox);
    expect(onToggleDirect).toHaveBeenCalledWith("usuarios.rol.update");

    // Redundante (por rol + directo) -> conmutable para poder limpiarlo
    const redundantCheckbox = screen.getByRole("checkbox", { name: /usuarios\.usuario\.show/ });
    expect(redundantCheckbox).toBeChecked();
    expect(redundantCheckbox).toBeEnabled();

    // Bloqueado por delegación (grantLock devuelve false)
    const lockedCheckbox = screen.getByRole("checkbox", { name: /usuarios\.usuario\.destroy/ });
    expect(lockedCheckbox).not.toBeChecked();
    expect(lockedCheckbox).toBeDisabled();
  });

  test("en modo readOnly deshabilita todas las casillas", () => {
    render(
      <PermissionEditor
        roles={["admin"]}
        directPermissions={["usuarios.rol.update"]}
        catalog={catalog}
        readOnly
      />,
    );

    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).toBeDisabled();
    }
  });

  test("colapsa y expande módulos por acordeón y abre coincidencias al buscar", async () => {
    const user = userEvent.setup();

    render(
      <PermissionEditor
        roles={["admin"]}
        directPermissions={[]}
        catalog={catalog}
        readOnly={false}
      />,
    );

    // El segundo módulo ("Mis estudiantes") inicia colapsado
    expect(screen.queryByRole("checkbox", { name: /mis-estudiantes\.estudiante\.show/ })).not.toBeInTheDocument();

    // Al hacer clic en su cabecera se despliega
    await user.click(screen.getByRole("button", { name: /Mis estudiantes/ }));
    expect(screen.getByRole("checkbox", { name: /mis-estudiantes\.estudiante\.show/ })).toBeInTheDocument();

    // Colapsar de nuevo y buscar: el buscador abre automáticamente el módulo coincidente
    await user.click(screen.getByRole("button", { name: /Mis estudiantes/ }));
    await user.type(screen.getByLabelText("Filtrar permisos"), "estudiante");
    expect(screen.getByRole("checkbox", { name: /mis-estudiantes\.estudiante\.show/ })).toBeInTheDocument();
  });
});
