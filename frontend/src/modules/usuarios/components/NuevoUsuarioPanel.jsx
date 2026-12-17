/**
 * React
 */
import { useImperativeHandle, useRef, useState } from "react";

/**
 * Redux
 */
import { useSelector } from "react-redux";

/**
 * RHF
 */
import { FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import MarbeteTag from "../../../components/ui/MarbeteTag";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useCreateUsuarioMutation } from "../usuariosApi";
import { useGrantLock } from "../hooks/useGrantLock";
import { emailRules, nameRules, normalizeCedula, requiresCedula, usernameRules } from "../rules";
import { OWNER_ROLE, createRoleBlockReason } from "../userRules";
import PermissionEditor from "./PermissionEditor";

const TITLE_ID = "nuevo-usuario-titulo";

const DEFAULT_VALUES = {
  name: "",
  username: "",
  email: "",
  roles: [],
  direct_permissions: [],
  enviar_activacion: true,
};

function buildCreatePayload(values) {
  const username = normalizeCedula(String(values.username ?? "").trim());
  const roles = values.roles ?? [];
  const isOwner = roles.includes(OWNER_ROLE);
  const permissions = isOwner ? [] : values.direct_permissions ?? [];

  const body = {
    name: String(values.name ?? "").trim(),
    username,
    email: String(values.email ?? "").trim(),
    roles,
    enviar_activacion: Boolean(values.enviar_activacion),
  };

  if (permissions.length > 0) {
    body.permissions = permissions;
  }

  return body;
}

function NuevoUsuarioForm({ ref, catalog, onClose, onCreated }) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [showDirectPerms, setShowDirectPerms] = useState(false);

  const actorIsOwner = useSelector((state) => state.auth.isOwner);
  const grantLock = useGrantLock(catalog.roles);
  const [createUsuario, { isLoading }] = useCreateUsuarioMutation();

  const methods = useForm({
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    getValues,
    trigger,
    formState: { isDirty },
  } = methods;

  const roles = useWatch({ control, name: "roles" }) ?? [];
  const directPermissions = useWatch({ control, name: "direct_permissions" }) ?? [];
  const enviarActivacion = useWatch({ control, name: "enviar_activacion" });

  const isOwnerDraft = roles.includes(OWNER_ROLE);
  const cedulaRequired = requiresCedula(roles);

  const requestClose = () => {
    if (isLoading) return;
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  useImperativeHandle(ref, () => ({ requestClose }));

  const toggleRole = (roleName) => {
    const next = roles.includes(roleName) ? roles.filter((r) => r !== roleName) : [...roles, roleName];
    setValue("roles", next, { shouldDirty: true });
    if (getValues("username")) {
      trigger("username");
    }
  };

  const toggleDirect = (permission) => {
    const next = directPermissions.includes(permission)
      ? directPermissions.filter((p) => p !== permission)
      : [...directPermissions, permission];
    setValue("direct_permissions", next, { shouldDirty: true });
  };

  const onSubmit = async (values) => {
    try {
      const res = await createUsuario({
        body: buildCreatePayload(values),
        setError,
      }).unwrap();
      onCreated(res?.data ?? null);
    } catch {
      // `createUsuario` ya mostró el aviso y mapeó los 422 al campo.
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        <Box sx={{ px: 3, pt: 2.5, pb: 2, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography id={TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25 }}>
                Nuevo usuario
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                Registra la cuenta y asigna su acceso inicial. La persona completará sus datos de contacto al activarla.
              </Typography>
            </Box>

            <IconButton size="small" aria-label="Cerrar panel" onClick={requestClose} disabled={isLoading}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>

        <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
          <Stack spacing={3}>
            <Box>
              <SectionLabel>Datos de acceso</SectionLabel>
              <Stack spacing={2.25} sx={{ mt: 1.5 }}>
                <InputHook
                  name="name"
                  label="Nombre completo"
                  size="small"
                  fullWidth
                  disabled={isLoading}
                  rules={nameRules}
                />

                <InputHook
                  name="username"
                  label={cedulaRequired ? "Cédula" : "Cédula o usuario"}
                  size="small"
                  fullWidth
                  disabled={isLoading}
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
                  disabled={isLoading}
                  rules={emailRules}
                />
              </Stack>
            </Box>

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
                    const lockReason = createRoleBlockReason({
                      actorIsOwner,
                      grantLock,
                      roleName: role.name,
                    });
                    const disabled = isLoading || Boolean(lockReason);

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
                            {lockReason && (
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
                      sx={{
                        transform: showDirectPerms ? "rotate(180deg)" : "none",
                        transition: "transform 150ms",
                      }}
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
                      readOnly={isLoading}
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
                    disabled={isLoading}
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
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 3,
            py: 1.75,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <Button type="button" color="inherit" onClick={requestClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={isLoading}>
            Crear usuario
          </Button>
        </Stack>
      </Box>

      <ConfirmDialog
        open={confirmDiscard}
        title="¿Descartar el registro?"
        text="Hay datos escritos para este nuevo usuario. Si cierras ahora, se perderán."
        confirmLabel="Descartar"
        color="warning"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
      />
    </FormProvider>
  );
}

/**
 * Panel de alta de una persona (`POST /usuarios`): nombre, cédula/usuario,
 * correo, roles, permisos directos opcionales y envío del enlace de activación.
 */
export default function NuevoUsuarioPanel({ open, catalog, onClose, onCreated }) {
  const formRef = useRef(null);
  const requestClose = () => (formRef.current ? formRef.current.requestClose() : onClose());

  return (
    <ResponsivePanel open={open} onClose={requestClose} labelledBy={TITLE_ID} width={580}>
      {open && <NuevoUsuarioForm ref={formRef} catalog={catalog} onClose={onClose} onCreated={onCreated} />}
    </ResponsivePanel>
  );
}
