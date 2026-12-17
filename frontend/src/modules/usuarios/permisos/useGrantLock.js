import { useSelector } from "react-redux";
import { hasPermission } from "../../../hooks/auth/useCanAccess";

/**
 * Regla de delegación en el cliente (espejo de `App\Support\GrantGuard`):
 * solo puedes conceder permisos que tú mismo tienes, y roles cuyos permisos
 * actuales en BD estén todos dentro de los tuyos. El Owner siempre puede todo.
 */
export function useGrantLock(rolesCatalog = []) {
  const permissions = useSelector((state) => state.auth.permissions);
  const isOwner = useSelector((state) => state.auth.isOwner);

  const canGrantPermission = (perm) => hasPermission(permissions, perm, isOwner);

  const missingForRole = (roleName) => {
    if (isOwner) return [];
    const role = rolesCatalog.find((item) => item.name === roleName);
    if (!role) return [];
    return (role.permissions ?? []).filter((perm) => !canGrantPermission(perm));
  };

  const canGrantRole = (roleName) => {
    if (isOwner) return true;
    if (roleName === "owner") return false;
    return missingForRole(roleName).length === 0;
  };

  return { canGrantPermission, canGrantRole, missingForRole, isOwner };
}
