/**
 * Reglas puras de dominio para editar cuentas, roles, permisos y selección en
 * bloque (espejo de `UserPolicy` y `UserAccessService` del backend).
 */

export const OWNER_ROLE = "owner";
export const BULK_MAX = 200;

export const isSelf = (actorId, target) => Boolean(actorId && target && Number(actorId) === Number(target.id));
export const isOwnerUser = (user) => Boolean(user?.roles?.includes(OWNER_ROLE));
export const isBaja = (user) => user?.estado === "baja";

/**
 * Motivo por el cual el actor no puede gestionar a `target` (Policy / baja),
 * o `null` si puede gestionarlo.
 */
export function manageBlockReason({ actorIsOwner = false }, target) {
  if (!target) return "Sin persona seleccionada";
  if (isBaja(target)) return "Las cuentas dadas de baja son de solo lectura";
  if (isOwnerUser(target) && !actorIsOwner) return "Solo otro Owner puede gestionar esta cuenta";
  return null;
}

/** Motivo por el cual no se pueden cambiar roles o permisos de `target`. */
export function accessBlockReason({ actorId, actorIsOwner = false }, target) {
  const base = manageBlockReason({ actorIsOwner }, target);
  if (base) return base;
  if (isSelf(actorId, target)) return "No puedes modificar tus propios roles ni permisos";
  return null;
}

/**
 * Motivo por el cual una fila queda bloqueada para selección en bloque
 * (`POST /usuarios/roles/bloque`), o `null` si es seleccionable.
 */
export function bulkLockReason({ actorId, actorIsOwner = false }, target) {
  return accessBlockReason({ actorId, actorIsOwner }, target);
}

/** ¿Puede el actor editar el correo de `target` desde la ficha de Usuarios? */
export function canEditEmail(actorId, target) {
  return !isSelf(actorId, target);
}

/**
 * Devuelve `null` si se puede alternar `roleName` en `target`, o el motivo del bloqueo.
 * Quitar un rol nunca está bloqueado por delegación (solo `owner` exige ser owner).
 */
export function roleToggleBlockReason({
  actorId,
  actorIsOwner = false,
  canEditRoles = false,
  grantLock,
  target,
  roleName,
  currentlyAssigned,
}) {
  if (!canEditRoles) return "No tienes permiso para cambiar roles";
  const accessLock = accessBlockReason({ actorId, actorIsOwner }, target);
  if (accessLock) return accessLock;

  if (roleName === OWNER_ROLE && !actorIsOwner) {
    return "Solo un Owner puede asignar o quitar el rol Owner";
  }

  if (!currentlyAssigned && grantLock && !grantLock.canGrantRole(roleName)) {
    return "No puedes conceder permisos que no tienes";
  }

  return null;
}

/**
 * Devuelve `null` si se puede alternar el permiso directo `permission`, o el
 * motivo del bloqueo. Quitar un permiso directo nunca exige delegación.
 */
export function directPermissionBlockReason({ canEditPermissions = false, grantLock, permission, currentlyDirect }) {
  if (!canEditPermissions) return "No tienes permiso para cambiar permisos directos";
  if (!currentlyDirect && grantLock && !grantLock.canGrantPermission(permission)) {
    return "No puedes conceder permisos que no tienes";
  }
  return null;
}
