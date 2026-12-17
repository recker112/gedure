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
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

/**
 * Components
 */
import MarbeteTag from "../../../components/ui/MarbeteTag";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useGrantLock } from "../hooks/useGrantLock";
import { OWNER_ROLE, roleToggleBlockReason } from "../userRules";
import PermissionEditor from "./PermissionEditor";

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
        {catalog.roles.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No hay roles disponibles en el catálogo.
          </Typography>
        ) : (
          <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
            {catalog.roles.map((role) => {
              const checked = roles.includes(role.name);
              const isRoleOwner = role.name === OWNER_ROLE;
              const lockReason = roleToggleBlockReason({
                actorId: perms.actorId,
                actorIsOwner: perms.actorIsOwner,
                canEditRoles: perms.canEditRoles,
                grantLock,
                target: usuario,
                roleName: role.name,
                currentlyAssigned: checked,
              });
              const disabled = Boolean(lockReason);

              const checkbox = (
                <Checkbox
                  size="small"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggleRole(role.name)}
                  slotProps={{ input: { "aria-label": role.label } }}
                  sx={{ p: 0.5 }}
                />
              );

              return (
                <Stack
                  key={role.name}
                  direction="row"
                  spacing={1.25}
                  sx={{ py: 1.25, alignItems: "flex-start" }}
                >
                  {lockReason ? (
                    <Tooltip title={lockReason} arrow>
                      <span style={{ display: "inline-flex" }}>{checkbox}</span>
                    </Tooltip>
                  ) : (
                    checkbox
                  )}

                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                      <MarbeteTag
                        color={isRoleOwner ? "primary" : "default"}
                        variant={isRoleOwner ? "solid" : "soft"}
                        holeColor="background.default"
                      >
                        {role.label}
                      </MarbeteTag>
                      {lockReason && perms.canEditRoles && (
                        <LockOutlinedIcon sx={{ fontSize: 14, color: "text.disabled" }} aria-hidden />
                      )}
                    </Stack>
                    {role.description && (
                      <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
                        {role.description}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        )}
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
