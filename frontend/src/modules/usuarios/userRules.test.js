import { describe, expect, test } from "vitest";

import {
  accessBlockReason,
  bulkLockReason,
  canCloseUserSessions,
  canDeactivateUser,
  canEditEmail,
  canReactivateUser,
  canResendActivation,
  canRestoreUser,
  canSuspendUser,
  createRoleBlockReason,
  directPermissionBlockReason,
  manageBlockReason,
  roleToggleBlockReason,
} from "./userRules";

const ownerTarget = { id: 1, estado: "activo", roles: ["owner"] };
const adminTarget = { id: 2, estado: "activo", roles: ["admin"] };
const pendingTarget = { id: 3, estado: "pendiente", roles: ["profesor"] };
const suspendedTarget = { id: 4, estado: "suspendido", roles: ["representante"] };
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

    // Quitar representante cuando tiene estudiantes vinculados -> bloqueado
    expect(
      roleToggleBlockReason({
        actorId: 9,
        actorIsOwner: true,
        canEditRoles: true,
        grantLock: { canGrantRole: () => true },
        target: { id: 2, estado: "activo", roles: ["representante"], estudiantes_count: 2 },
        roleName: "representante",
        currentlyAssigned: true,
      }),
    ).toMatch(/Desvincula antes sus estudiantes/);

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

  test("createRoleBlockReason bloquea owner y roles fuera de delegación", () => {
    const restricted = { canGrantRole: (name) => name === "profesor" };
    expect(createRoleBlockReason({ actorIsOwner: false, grantLock: restricted, roleName: "owner" })).toMatch(
      /Solo un Owner/,
    );
    expect(createRoleBlockReason({ actorIsOwner: false, grantLock: restricted, roleName: "admin" })).toMatch(
      /permisos que no tienes/,
    );
    expect(createRoleBlockReason({ actorIsOwner: false, grantLock: restricted, roleName: "profesor" })).toBeNull();
    expect(createRoleBlockReason({ actorIsOwner: true, grantLock: { canGrantRole: () => true }, roleName: "owner" })).toBeNull();
  });

  test("reglas de acciones de seguridad respetan estado, uno mismo y jerarquía de owner", () => {
    const ownerActor = { actorId: 1, actorIsOwner: true, hasCreate: true, hasUpdate: true, hasDestroy: true };
    const adminActor = { actorId: 2, actorIsOwner: false, hasCreate: true, hasUpdate: true, hasDestroy: true };

    expect(canResendActivation(ownerActor, pendingTarget)).toBe(true);
    expect(canResendActivation(ownerActor, adminTarget)).toBe(false);
    expect(canResendActivation(ownerActor, suspendedTarget)).toBe(false);

    expect(canSuspendUser(ownerActor, adminTarget)).toBe(true);
    expect(canSuspendUser(ownerActor, pendingTarget)).toBe(true);
    expect(canSuspendUser(ownerActor, ownerTarget)).toBe(false); // uno mismo
    expect(canSuspendUser(ownerActor, suspendedTarget)).toBe(false);
    expect(canSuspendUser(adminActor, ownerTarget)).toBe(false); // jerarquía

    expect(canReactivateUser(ownerActor, suspendedTarget)).toBe(true);
    expect(canReactivateUser(ownerActor, adminTarget)).toBe(false);

    expect(canCloseUserSessions(ownerActor, adminTarget)).toBe(true);
    expect(canCloseUserSessions(ownerActor, ownerTarget)).toBe(false); // uno mismo
    expect(canCloseUserSessions(ownerActor, bajaTarget)).toBe(false);

    expect(canDeactivateUser(ownerActor, adminTarget)).toBe(true);
    expect(canDeactivateUser(ownerActor, ownerTarget)).toBe(false); // uno mismo
    expect(canDeactivateUser(ownerActor, bajaTarget)).toBe(false);

    expect(canRestoreUser(ownerActor, bajaTarget)).toBe(true);
    expect(canRestoreUser(adminActor, { id: 9, estado: "baja", roles: ["owner"] })).toBe(false);
    expect(canRestoreUser(ownerActor, adminTarget)).toBe(false);
  });
});
