/**
 * React
 */
import { useState } from "react";

/**
 * Redux
 */
import { useSelector } from "react-redux";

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
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Collapse from "@mui/material/Collapse";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useGrantLock } from "../permisos/useGrantLock";
import { emailRules, nameRules, requiresCedula, usernameRules } from "../rules";
import { OWNER_ROLE, createRoleBlockReason } from "../userRules";
import PermissionEditor from "../permisos/PermissionEditor";
import RolesChecklist from "../permisos/RolesChecklist";

/**
 * Campos del formulario de alta (`NuevoUsuarioPanel`): datos de acceso, roles,
 * permisos directos opcionales y casilla de envío del enlace de activación.
 */
export default function NuevoUsuarioFields({ catalog, disabled }) {
  const [showDirectPerms, setShowDirectPerms] = useState(false);

  const actorIsOwner = useSelector((state) => state.auth.isOwner);
  const grantLock = useGrantLock(catalog.roles);
  const { control, setValue, getValues, trigger } = useFormContext();

  const roles = useWatch({ control, name: "roles" }) ?? [];
  const directPermissions = useWatch({ control, name: "direct_permissions" }) ?? [];
  const enviarActivacion = useWatch({ control, name: "enviar_activacion" });

  const isOwnerDraft = roles.includes(OWNER_ROLE);
  const cedulaRequired = requiresCedula(roles);

  const toggleRole = (roleName) => {
    const next = roles.includes(roleName) ? roles.filter((r) => r !== roleName) : [...roles, roleName];
    setValue("roles", next, { shouldDirty: true });
    if (getValues("username")) trigger("username");
  };

  const toggleDirect = (permission) => {
    const next = directPermissions.includes(permission)
      ? directPermissions.filter((p) => p !== permission)
      : [...directPermissions, permission];
    setValue("direct_permissions", next, { shouldDirty: true });
  };

  return (
    <Stack spacing={3}>
      <Box>
        <SectionLabel>Datos de acceso</SectionLabel>
        <Stack spacing={2.25} sx={{ mt: 1.5 }}>
          <InputHook
            name="name"
            label="Nombre completo"
            size="small"
            fullWidth
            disabled={disabled}
            rules={nameRules}
          />

          <InputHook
            name="username"
            label={cedulaRequired ? "Cédula" : "Cédula o usuario"}
            size="small"
            fullWidth
            disabled={disabled}
            rules={usernameRules(roles)}
            helperText={
              cedulaRequired
                ? "Obligatorio en formato cédula (ej. 12345678 o E84123456)."
                : "Para profesores y representantes debe ser su cédula."
            }
          />

          <InputHook
            name="email"
            label="Correo electrónico"
            type="email"
            size="small"
            fullWidth
            disabled={disabled}
            rules={emailRules}
          />
        </Stack>
      </Box>

      <Box>
        <SectionLabel>Roles</SectionLabel>
        <RolesChecklist
          roles={catalog.roles}
          selected={roles}
          disabled={disabled}
          getLockReason={(role) => createRoleBlockReason({ actorIsOwner, grantLock, roleName: role.name })}
          onToggle={toggleRole}
        />
      </Box>

      {isOwnerDraft ? (
        <Alert severity="info" variant="standard">
          <AlertTitle>Acceso total como Owner</AlertTitle>
          El rol Owner concede acceso completo al sistema, por lo que no requiere permisos directos adicionales.
        </Alert>
      ) : (
        <Box>
          <Button
            type="button"
            color="inherit"
            size="small"
            endIcon={
              <ExpandMoreIcon
                sx={{ transform: showDirectPerms ? "rotate(180deg)" : "none", transition: "transform 150ms" }}
              />
            }
            onClick={() => setShowDirectPerms((prev) => !prev)}
            sx={{ px: 0, textTransform: "none", fontWeight: 600 }}
          >
            Permisos directos opcionales
            {directPermissions.length > 0 ? ` (${directPermissions.length})` : ""}
          </Button>

          <Collapse in={showDirectPerms} unmountOnExit>
            <Box sx={{ mt: 1.5 }}>
              <PermissionEditor
                roles={roles}
                directPermissions={directPermissions}
                catalog={catalog}
                readOnly={disabled}
                grantLock={grantLock}
                onToggleDirect={toggleDirect}
              />
            </Box>
          </Collapse>
        </Box>
      )}

      <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
        <SectionLabel>Activación</SectionLabel>
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={Boolean(enviarActivacion)}
              disabled={disabled}
              onChange={(e) => setValue("enviar_activacion", e.target.checked, { shouldDirty: true })}
            />
          }
          label="Enviar enlace de activación ahora"
          sx={{ mt: 0.5 }}
        />
        <Typography variant="caption" color="textSecondary" component="p" sx={{ ml: 3.5 }}>
          Enviaremos un correo para que la persona complete sus datos y elija su contraseña. El enlace caduca en 7 días.
        </Typography>
      </Box>
    </Stack>
  );
}
