import { describe, expect, test } from "vitest";

import { effectivePermissions, groupByModule, inheritedPermissions, permissionStates } from "./permissions";
import { PERMISOS_CATALOG, ROLES_CATALOG } from "../test/usuariosBackend";

describe("permissions (modelo aditivo)", () => {
  const user = {
    roles: ["admin", "representante"],
    direct_permissions: ["usuarios.rol.update", "usuarios.usuario.show"],
  };

  test("calcula permisos heredados por rol con su origen", () => {
    const map = inheritedPermissions(user.roles, ROLES_CATALOG);
    expect(map.get("usuarios.usuario.show")).toEqual(["Administración"]);
    expect(map.get("mis-estudiantes.estudiante.show")).toEqual(["Representante"]);
    expect(map.has("usuarios.rol.update")).toBe(false);
  });

  test("calcula el conjunto de permisos efectivos (roles ∪ directos)", () => {
    const set = effectivePermissions(user, ROLES_CATALOG);
    expect(set.has("usuarios.usuario.show")).toBe(true);
    expect(set.has("usuarios.rol.update")).toBe(true);
    expect(set.has("mis-estudiantes.estudiante.show")).toBe(true);
    expect(set.has("usuarios.usuario.destroy")).toBe(false);
  });

  test("clasifica cada permiso en role, direct, redundant o none", () => {
    const all = PERMISOS_CATALOG.flatMap((g) => g.permissions);
    const states = permissionStates(user, ROLES_CATALOG, all);

    expect(states.get("usuarios.usuario.show")).toEqual({
      status: "redundant",
      granted: true,
      sources: ["Administración"],
    });
    expect(states.get("usuarios.usuario.create")).toEqual({
      status: "role",
      granted: true,
      sources: ["Administración"],
    });
    expect(states.get("usuarios.rol.update")).toEqual({
      status: "direct",
      granted: true,
      sources: [],
    });
    expect(states.get("usuarios.usuario.destroy")).toEqual({
      status: "none",
      granted: false,
      sources: [],
    });
  });

  test("agrupa por módulo y recurso respetando onlyGranted y query", () => {
    const all = PERMISOS_CATALOG.flatMap((g) => g.permissions);
    const states = permissionStates(user, ROLES_CATALOG, all);

    const grantedOnly = groupByModule(PERMISOS_CATALOG, states, { onlyGranted: true });
    expect(grantedOnly).toHaveLength(2);
    expect(grantedOnly[0].grantedCount).toBe(4);
    expect(grantedOnly[0].totalCount).toBe(5);

    const searched = groupByModule(PERMISOS_CATALOG, states, { onlyGranted: false, query: "destroy" });
    expect(searched).toHaveLength(1);
    expect(searched[0].resources[0].items.map((i) => i.name)).toEqual(["usuarios.usuario.destroy"]);
  });
});
