/**
 * Lógica pura del modelo aditivo de permisos (roles ∪ directos) compartida
 * entre la vista de lectura (PR #5) y el editor de permisos (PR #6).
 */

/**
 * Mapa `permiso -> string[]` (nombres de roles que lo conceden) para los roles
 * asignados a una persona, cruzados con el catálogo actual de `/roles`.
 */
export function inheritedPermissions(userRoles = [], rolesCatalog = []) {
  const map = new Map();
  const assigned = new Set(userRoles);

  for (const role of rolesCatalog) {
    if (!assigned.has(role.name)) continue;
    const roleLabel = role.label || role.name;
    for (const perm of role.permissions ?? []) {
      const list = map.get(perm);
      if (list) list.push(roleLabel);
      else map.set(perm, [roleLabel]);
    }
  }

  return map;
}

/**
 * Conjunto (`Set`) de permisos efectivos de una persona: heredados por rol ∪ directos.
 */
export function effectivePermissions(user, rolesCatalog = []) {
  const effective = new Set(user?.direct_permissions ?? []);
  for (const perm of inheritedPermissions(user?.roles, rolesCatalog).keys()) {
    effective.add(perm);
  }
  return effective;
}

/**
 * Estado de cada permiso para una persona:
 * - `role`: concedido solo por uno o más roles (`sources`: nombres de roles).
 * - `direct`: concedido solo de forma directa.
 * - `redundant`: concedido tanto por rol como de forma directa.
 * - `none`: no concedido.
 */
export function permissionStates(user, rolesCatalog = [], allPermissions = []) {
  const inherited = inheritedPermissions(user?.roles, rolesCatalog);
  const direct = new Set(user?.direct_permissions ?? []);
  const states = new Map();

  const universe = new Set([...allPermissions, ...inherited.keys(), ...direct]);
  for (const perm of universe) {
    const sources = inherited.get(perm) ?? [];
    const hasRole = sources.length > 0;
    const hasDirect = direct.has(perm);

    let status = "none";
    if (hasRole && hasDirect) status = "redundant";
    else if (hasRole) status = "role";
    else if (hasDirect) status = "direct";

    states.set(perm, { status, granted: hasRole || hasDirect, sources });
  }

  return states;
}

/**
 * Agrupa el catálogo de permisos por módulo y, dentro de cada módulo, por
 * recurso (`modulo.recurso.accion`), anexando el estado calculado de cada permiso.
 */
export function groupByModule(catalogGroups = [], states = new Map(), { onlyGranted = false, query = "" } = {}) {
  const needle = query.trim().toLowerCase();

  return catalogGroups
    .map(({ modulo, permissions }) => {
      const byResource = new Map();

      for (const perm of permissions) {
        const state = states.get(perm) ?? { status: "none", granted: false, sources: [] };
        if (onlyGranted && !state.granted) continue;

        const parts = perm.split(".");
        const resource = parts[1] ?? "general";

        if (needle && !perm.toLowerCase().includes(needle) && !resource.toLowerCase().includes(needle)) {
          continue;
        }

        const entry = { name: perm, resource, action: parts.slice(2).join(".") || perm, ...state };
        const bucket = byResource.get(resource);
        if (bucket) bucket.push(entry);
        else byResource.set(resource, [entry]);
      }

      const resources = [...byResource.entries()].map(([resource, items]) => ({ resource, items }));
      const grantedCount = permissions.filter((perm) => states.get(perm)?.granted).length;

      return {
        modulo,
        totalCount: permissions.length,
        grantedCount,
        resources,
      };
    })
    .filter((group) => group.resources.length > 0);
}
