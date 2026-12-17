import { describe, expect, test } from "vitest";

import {
  accessBlockReason,
  bulkLockReason,
  canEditEmail,
  directPermissionBlockReason,
  manageBlockReason,
  roleToggleBlockReason,
} from "./userRules";

const ownerTarget = { id: 1, estado: "activo", roles: ["owner"] };
const adminTarget = { id: 2, estado: "activo", roles: ["admin"] };
const bajaTarget = { id: 5, estado: "baja", roles: [] };

describe("userRules (reglas de dominio)", () => {
  test("bloquea gestión sobre cuentas de baja y sobre owners si el actor no es owner", () => {
    expect(manageBlockReason({ actorIsOwner: true }, bajaTarget)).toMatch(/solo lectura/);
    expect(manageBlockReason({ actorIsOwner: false }, ownerTarget)).toMatch(/Solo otro Owner/);
    expect(manageBlockReason({ actorIsOwner: true }, ownerTarget)).toBeNull();
    expect(manageBlockReason({ actorIsOwner: false }, adminTarget)).toBeNull();
  });

  test("impide cambiar roles/permisos ni seleccionarse en bloque a uno mismo", () => {
    expect(accessBlockReason({ actorId: 2, actorIsOwner: false }, adminTarget)).toMatch(/propios roles/);
    expect(bulkLockReason({ actorId: 2, actorIsOwner: false }, adminTarget)).toMatch(/propios roles/);
    expect(canEditEmail(2, adminTarget)).toBe(false);
    expect(canEditEmail(1, adminTarget)).toBe(true);
  });

  test("respeta jerarquía de owner y delegación al añadir roles; quitar no exige delegación", () => {
    const restrictedGrant = { canGrantRole: (name) => name === "representante" };

    expect(
      roleToggleBlockReason({
        actorId: 9,
        actorIsOwner: false,
        canEditRoles: true,
        grantLock: restrictedGrant,
        target: adminTarget,
        roleName: "owner",
        currentlyAssigned: false,
      }),
    ).toMatch(/Solo un Owner/);

    expect(
      roleToggleBlockReason({
        actorId: 9,
        actorIsOwner: false,
        canEditRoles: true,
        grantLock: restrictedGrant,
        target: adminTarget,
        roleName: "admin",
        currentlyAssigned: false,
      }),
    ).toMatch(/permisos que no tienes/);

    // Quitar un rol que ya tiene nunca exige delegación
    expect(
      roleToggleBlockReason({
        actorId: 9,
        actorIsOwner: false,
        canEditRoles: true,
        grantLock: restrictedGrant,
        target: adminTarget,
        roleName: "admin",
        currentlyAssigned: true,
      }),
    ).toBeNull();
  });

  test("directPermissionBlockReason bloquea conceder sin permiso, pero permite revocar", () => {
    const grantLock = { canGrantPermission: (p) => p === "usuarios.usuario.show" };

    expect(
      directPermissionBlockReason({
        canEditPermissions: true,
        grantLock,
        permission: "usuarios.rol.update",
        currentlyDirect: false,
      }),
    ).toMatch(/permisos que no tienes/);

    expect(
      directPermissionBlockReason({
        canEditPermissions: true,
        grantLock,
        permission: "usuarios.rol.update",
        currentlyDirect: true,
      }),
    ).toBeNull();
  });
});
