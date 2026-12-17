import { useSelector } from "react-redux";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { useSessionUser } from "../../../hooks/auth/useSessionUser";
import { accessBlockReason, canEditEmail, isBaja, isSelf, manageBlockReason } from "../userRules";

/**
 * Permisos efectivos del actor actual sobre una persona concreta (`target`).
 * Cada componente consulta sus propias capacidades en vez de recibir flags por props.
 */
export function useUserPermissions(target) {
  const { id: actorId } = useSessionUser();
  const actorIsOwner = useSelector((state) => state.auth.isOwner);
  const can = useCanAccess();

  const actor = { actorId, actorIsOwner };
  const manageLock = manageBlockReason(actor, target);
  const accessLock = accessBlockReason(actor, target);

  const hasUpdateData = can({ permission: "usuarios.usuario.update" });
  const hasUpdateRoles = can({ permission: "usuarios.rol.update" });
  const hasUpdatePerms = can({ permission: "usuarios.permiso.update" });

  return {
    actorId,
    actorIsOwner,
    self: isSelf(actorId, target),
    baja: isBaja(target),
    manageLock,
    accessLock,
    canEditData: Boolean(target && hasUpdateData && !manageLock),
    canEditEmail: Boolean(target && hasUpdateData && !manageLock && canEditEmail(actorId, target)),
    canEditRoles: Boolean(target && hasUpdateRoles && !accessLock),
    canEditPermissions: Boolean(target && hasUpdatePerms && !accessLock),
    canBulkRoles: hasUpdateRoles,
  };
}
