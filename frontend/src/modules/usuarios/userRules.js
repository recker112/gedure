/**
 * Reglas puras de dominio para editar cuentas, roles, permisos y selección en
 * bloque (espejo de `UserPolicy` y `UserAccessService` del backend).
 */

export const OWNER_ROLE = "owner";
export const BULK_MAX = 200;

export const isSelf = (actorId, target) => Boolean(actorId && target && Number(actorId) === Number(target.id));
export const isOwnerUser = (user) => Boolean(user?.roles?.includes(OWNER_ROLE));
export const isBaja = (user) => user?.estado === "baja";
export const isPendiente = (user) => user?.estado === "pendiente";
export const isSuspendido = (user) => user?.estado === "suspendido";

/**
 * Motivo por el cual el actor no puede gestionar a `target` por jerarquía de
 * owner (espejo de `UserPolicy::manage`), independientemente de si está de baja.
 */
export function ownerBlockReason({ actorIsOwner = false }, target) {
  if (!target) return "Sin persona seleccionada";
  if (isOwnerUser(target) && !actorIsOwner) return "Solo otro Owner puede gestionar esta cuenta";
  return null;
}

/**
 * Motivo por el cual el actor no puede editar a `target` (Policy / baja),
 * o `null` si puede editarlo.
 */
export function manageBlockReason({ actorIsOwner = false }, target) {
  if (!target) return "Sin persona seleccionada";
  if (isBaja(target)) return "Las cuentas dadas de baja son de solo lectura";
  return ownerBlockReason({ actorIsOwner }, target);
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

  if (roleName === "representante" && currentlyAssigned && Number(target?.estudiantes_count ?? 0) > 0) {
    return "Desvincula antes sus estudiantes";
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

/**
 * Motivo por el cual no se puede asignar `roleName` durante el alta de una
 * persona (`POST /usuarios`), o `null` si está permitido.
 */
export function createRoleBlockReason({ actorIsOwner = false, grantLock, roleName }) {
  if (roleName === OWNER_ROLE && !actorIsOwner) {
    return "Solo un Owner puede asignar el rol Owner";
  }
  if (grantLock && !grantLock.canGrantRole(roleName)) {
    return "No puedes conceder permisos que no tienes";
  }
  return null;
}

/** ¿Se puede reenviar el enlace de activación a `target`? */
export function canResendActivation({ actorIsOwner = false, hasCreate = false }, target) {
  return Boolean(hasCreate && target && isPendiente(target) && !ownerBlockReason({ actorIsOwner }, target));
}

/** ¿Se puede suspender a `target`? (No a uno mismo, no ya suspendida, no de baja.) */
export function canSuspendUser({ actorId, actorIsOwner = false, hasUpdate = false }, target) {
  return Boolean(
    hasUpdate &&
      target &&
      !isSelf(actorId, target) &&
      !isBaja(target) &&
      !isSuspendido(target) &&
      !ownerBlockReason({ actorIsOwner }, target),
  );
}

/** ¿Se puede reactivar a `target`? */
export function canReactivateUser({ actorIsOwner = false, hasUpdate = false }, target) {
  return Boolean(hasUpdate && target && isSuspendido(target) && !ownerBlockReason({ actorIsOwner }, target));
}

/** ¿Se pueden cerrar todas las sesiones de `target`? (Oculto para uno mismo y bajas.) */
export function canCloseUserSessions({ actorId, actorIsOwner = false, hasUpdate = false }, target) {
  return Boolean(
    hasUpdate && target && !isSelf(actorId, target) && !isBaja(target) && !ownerBlockReason({ actorIsOwner }, target),
  );
}

/** ¿Se puede dar de baja a `target`? (No a uno mismo ni a cuentas ya dadas de baja.) */
export function canDeactivateUser({ actorId, actorIsOwner = false, hasDestroy = false }, target) {
  return Boolean(
    hasDestroy && target && !isSelf(actorId, target) && !isBaja(target) && !ownerBlockReason({ actorIsOwner }, target),
  );
}

/** ¿Se puede restaurar a `target`? */
export function canRestoreUser({ actorIsOwner = false, hasDestroy = false }, target) {
  return Boolean(hasDestroy && target && isBaja(target) && !ownerBlockReason({ actorIsOwner }, target));
}
