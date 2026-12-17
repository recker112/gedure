/**
 * RHF
 */
import { useFormContext, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";

/**
 * Components
 */
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useGrantLock } from "../../permisos/useGrantLock";
import { OWNER_ROLE, roleToggleBlockReason } from "../../userRules";
import PermissionEditor from "../../permisos/PermissionEditor";
import RolesChecklist from "../../permisos/RolesChecklist";

/**
 * Pestaña Acceso de la ficha: selector de roles + editor aditivo de permisos
 * directos conectado al borrador compartido de `UsuarioPanel`.
 */
export default function UsuarioAccesoTab({ usuario, catalog, perms }) {
  const { setValue } = useFormContext();
  const roles = useWatch({ name: "roles" }) ?? usuario.roles ?? [];
  const directPermissions = useWatch({ name: "direct_permissions" }) ?? usuario.direct_permissions ?? [];

  const grantLock = useGrantLock(catalog.roles);
  const isOwnerDraft = roles.includes(OWNER_ROLE);

  const toggleRole = (roleName) => {
    const next = roles.includes(roleName)
      ? roles.filter((r) => r !== roleName)
      : [...roles, roleName];
    setValue("roles", next, { shouldDirty: true });
  };

  const toggleDirect = (permission) => {
    const next = directPermissions.includes(permission)
      ? directPermissions.filter((p) => p !== permission)
      : [...directPermissions, permission];
    setValue("direct_permissions", next, { shouldDirty: true });
  };

  return (
    <Stack spacing={3}>
      {perms.accessLock && (
        <Alert severity="info" variant="standard">
          {perms.accessLock}
        </Alert>
      )}

      <Box>
        <SectionLabel>Roles</SectionLabel>
        <RolesChecklist
          roles={catalog.roles}
          selected={roles}
          showLockIcon={perms.canEditRoles}
          getLockReason={(role, checked) =>
            roleToggleBlockReason({
              actorId: perms.actorId,
              actorIsOwner: perms.actorIsOwner,
              canEditRoles: perms.canEditRoles,
              grantLock,
              target: usuario,
              roleName: role.name,
              currentlyAssigned: checked,
            })
          }
          onToggle={toggleRole}
        />
      </Box>

      {isOwnerDraft ? (
        <Alert severity="info" variant="standard">
          <AlertTitle>Acceso total como Owner</AlertTitle>
          Esta cuenta tiene el rol Owner y pasa todas las comprobaciones de permisos del sistema.
        </Alert>
      ) : (
        <Box>
          <SectionLabel>Permisos efectivos</SectionLabel>
          <PermissionEditor
            roles={roles}
            directPermissions={directPermissions}
            catalog={catalog}
            readOnly={!perms.canEditPermissions}
            grantLock={grantLock}
            onToggleDirect={toggleDirect}
          />
        </Box>
      )}
    </Stack>
  );
}
