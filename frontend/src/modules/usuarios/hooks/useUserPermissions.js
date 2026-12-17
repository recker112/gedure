import { useSelector } from "react-redux";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { useSessionUser } from "../../../hooks/auth/useSessionUser";
import {
  accessBlockReason,
  canCloseUserSessions,
  canDeactivateUser,
  canEditEmail,
  canReactivateUser,
  canResendActivation,
  canRestoreUser,
  canSuspendUser,
  isBaja,
  isSelf,
  manageBlockReason,
  ownerBlockReason,
} from "../userRules";

/**
 * Permisos efectivos del actor actual sobre una persona concreta (`target`).
 * Cada componente consulta sus propias capacidades en vez de recibir flags por props.
 */
export function useUserPermissions(target) {
  const { id: actorId } = useSessionUser();
  const actorIsOwner = useSelector((state) => state.auth.isOwner);
  const can = useCanAccess();

  const actor = { actorId, actorIsOwner };
  const ownerLock = ownerBlockReason(actor, target);
  const manageLock = manageBlockReason(actor, target);
  const accessLock = accessBlockReason(actor, target);

  const hasCreate = can({ permission: "usuarios.usuario.create" });
  const hasUpdateData = can({ permission: "usuarios.usuario.update" });
  const hasDestroy = can({ permission: "usuarios.usuario.destroy" });
  const hasUpdateRoles = can({ permission: "usuarios.rol.update" });
  const hasUpdatePerms = can({ permission: "usuarios.permiso.update" });

  return {
    actorId,
    actorIsOwner,
    self: isSelf(actorId, target),
    baja: isBaja(target),
    ownerLock,
    manageLock,
    accessLock,
    canEditData: Boolean(target && hasUpdateData && !manageLock),
    canEditEmail: Boolean(target && hasUpdateData && !manageLock && canEditEmail(actorId, target)),
    canEditRoles: Boolean(target && hasUpdateRoles && !accessLock),
    canEditPermissions: Boolean(target && hasUpdatePerms && !accessLock),
    canBulkRoles: hasUpdateRoles,
    canResendActivation: canResendActivation({ actorIsOwner, hasCreate }, target),
    canSuspend: canSuspendUser({ actorId, actorIsOwner, hasUpdate: hasUpdateData }, target),
    canReactivate: canReactivateUser({ actorIsOwner, hasUpdate: hasUpdateData }, target),
    canCloseSessions: canCloseUserSessions({ actorId, actorIsOwner, hasUpdate: hasUpdateData }, target),
    canDeactivate: canDeactivateUser({ actorId, actorIsOwner, hasDestroy }, target),
    canRestore: canRestoreUser({ actorIsOwner, hasDestroy }, target),
  };
}
