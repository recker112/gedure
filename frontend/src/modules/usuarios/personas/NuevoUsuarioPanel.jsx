/**
 * React
 */
import { useImperativeHandle, useRef, useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";

/**
 * Module
 */
import { useCreateUsuarioMutation } from "../usuariosApi";
import { normalizeCedula } from "../rules";
import { OWNER_ROLE } from "../userRules";
import NuevoUsuarioFields from "./NuevoUsuarioFields";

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
  const roles = values.roles ?? [];
  const permissions = roles.includes(OWNER_ROLE) ? [] : values.direct_permissions ?? [];

  const body = {
    name: String(values.name ?? "").trim(),
    username: normalizeCedula(String(values.username ?? "").trim()),
    email: String(values.email ?? "").trim(),
    roles,
    enviar_activacion: Boolean(values.enviar_activacion),
  };

  if (permissions.length > 0) body.permissions = permissions;

  return body;
}

function NuevoUsuarioForm({ ref, catalog, onClose, onCreated }) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [createUsuario, { isLoading }] = useCreateUsuarioMutation();

  const methods = useForm({
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  const {
    handleSubmit,
    setError,
    formState: { isDirty },
  } = methods;

  const requestClose = () => {
    if (isLoading) return;
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  useImperativeHandle(ref, () => ({ requestClose }));

  const onSubmit = async (values) => {
    try {
      const res = await createUsuario({ body: buildCreatePayload(values), setError }).unwrap();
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
          <NuevoUsuarioFields catalog={catalog} disabled={isLoading} />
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
