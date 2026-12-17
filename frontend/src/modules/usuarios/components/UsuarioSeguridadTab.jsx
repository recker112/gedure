/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  useBajaUsuarioMutation,
  useCerrarSesionesMutation,
  useReactivarUsuarioMutation,
  useReenviarActivacionMutation,
  useRestaurarUsuarioMutation,
  useSuspenderUsuarioMutation,
} from "../usuariosApi";
import { formatDateTime } from "../permissionLabels";
import { MOTIVO_MAX_LENGTH } from "../rules";
import UserStatusNotice from "./UserStatusNotice";

function ActionRow({ title, description, buttonLabel, color = "inherit", onClick, disabled }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{ py: 1.75, alignItems: { sm: "center" }, justifyContent: "space-between" }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.25 }}>
          {description}
        </Typography>
      </Box>
      <Button
        type="button"
        variant="outlined"
        size="small"
        color={color}
        disabled={disabled}
        onClick={onClick}
        sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
      >
        {buttonLabel}
      </Button>
    </Stack>
  );
}

/**
 * Pestaña Seguridad de la ficha: resumen del estado de la cuenta, marcas de
 * tiempo y acciones de activación, sesiones, suspensión y baja/restauración,
 * cada una con confirmación.
 */
export default function UsuarioSeguridadTab({ usuario, perms }) {
  const [dialog, setDialog] = useState(null);
  const [motivo, setMotivo] = useState("");

  const [reenviarActivacion, reenviarState] = useReenviarActivacionMutation();
  const [cerrarSesiones, sesionesState] = useCerrarSesionesMutation();
  const [suspenderUsuario, suspenderState] = useSuspenderUsuarioMutation();
  const [reactivarUsuario, reactivarState] = useReactivarUsuarioMutation();
  const [bajaUsuario, bajaState] = useBajaUsuarioMutation();
  const [restaurarUsuario, restaurarState] = useRestaurarUsuarioMutation();

  const busy =
    reenviarState.isLoading ||
    sesionesState.isLoading ||
    suspenderState.isLoading ||
    reactivarState.isLoading ||
    bajaState.isLoading ||
    restaurarState.isLoading;

  const openDialog = (type) => {
    setMotivo("");
    setDialog(type);
  };

  const closeDialog = () => {
    if (busy) return;
    setDialog(null);
    setMotivo("");
  };

  const handleConfirm = async () => {
    const id = usuario.id;
    try {
      if (dialog === "activacion") {
        await reenviarActivacion({ id }).unwrap();
      } else if (dialog === "sesiones") {
        await cerrarSesiones({ id }).unwrap();
      } else if (dialog === "suspender") {
        const cleanMotivo = motivo.trim();
        await suspenderUsuario({ id, motivo: cleanMotivo || undefined }).unwrap();
      } else if (dialog === "reactivar") {
        await reactivarUsuario({ id }).unwrap();
      } else if (dialog === "baja") {
        await bajaUsuario({ id }).unwrap();
      } else if (dialog === "restaurar") {
        await restaurarUsuario({ id }).unwrap();
      }
      setDialog(null);
      setMotivo("");
    } catch {
      // El aviso de error lo muestra cada mutación mediante `handleQueryError`.
    }
  };

  const details = [
    { label: "Cuenta creada", value: formatDateTime(usuario.created_at) },
    { label: "Activada", value: formatDateTime(usuario.activated_at, "Pendiente") },
    { label: "Último acceso", value: formatDateTime(usuario.last_login_at, "Sin accesos") },
  ];

  const actions = [];
  if (perms.canResendActivation) {
    actions.push({
      key: "activacion",
      title: "Reenviar enlace de activación",
      description: "Envía un correo nuevo para elegir contraseña; el enlace anterior dejará de valer.",
      buttonLabel: "Reenviar enlace",
      color: "primary",
    });
  }
  if (perms.canCloseSessions) {
    actions.push({
      key: "sesiones",
      title: "Cerrar todas sus sesiones",
      description: "Revoca todos los dispositivos conectados; tendrá que volver a iniciar sesión.",
      buttonLabel: "Cerrar sesiones",
      color: "warning",
    });
  }
  if (perms.canSuspend) {
    actions.push({
      key: "suspender",
      title: "Suspender cuenta",
      description: "Bloquea el acceso de forma temporal y cierra sus sesiones sin borrar datos.",
      buttonLabel: "Suspender",
      color: "warning",
    });
  }
  if (perms.canReactivate) {
    actions.push({
      key: "reactivar",
      title: "Reactivar cuenta",
      description: "Levanta la suspensión y permite volver a iniciar sesión.",
      buttonLabel: "Reactivar",
      color: "primary",
    });
  }
  if (perms.canDeactivate) {
    actions.push({
      key: "baja",
      title: "Dar de baja",
      description: "Desactiva la cuenta, cierra sus sesiones y la oculta del listado activo.",
      buttonLabel: "Dar de baja",
      color: "error",
    });
  }
  if (perms.canRestore) {
    actions.push({
      key: "restaurar",
      title: "Restaurar cuenta",
      description: "Vuelve a habilitar la cuenta y limpia cualquier suspensión previa.",
      buttonLabel: "Restaurar",
      color: "primary",
    });
  }

  const dialogConfig = {
    activacion: {
      title: "¿Reenviar enlace de activación?",
      text: `Se enviará un nuevo enlace a ${usuario.email}. El enlace anterior dejará de funcionar.`,
      confirmLabel: "Reenviar",
      color: "primary",
    },
    sesiones: {
      title: "¿Cerrar todas sus sesiones?",
      text: `${usuario.name} deberá volver a iniciar sesión en todos sus dispositivos.`,
      confirmLabel: "Cerrar sesiones",
      color: "warning",
    },
    suspender: {
      title: "¿Suspender esta cuenta?",
      text: `${usuario.name} no podrá acceder a Gedure y se cerrarán sus sesiones activas. No se enviará correo de aviso.`,
      confirmLabel: "Suspender",
      color: "warning",
    },
    reactivar: {
      title: "¿Reactivar esta cuenta?",
      text: `${usuario.name} recuperará el acceso a su cuenta.`,
      confirmLabel: "Reactivar",
      color: "primary",
    },
    baja: {
      title: "¿Dar de baja esta cuenta?",
      text: `${usuario.name} dejará de poder iniciar sesión y pasará al archivo de bajas. Podrás restaurarla más adelante.`,
      confirmLabel: "Dar de baja",
      color: "error",
    },
    restaurar: {
      title: "¿Restaurar esta cuenta?",
      text: `${usuario.name} volverá a estar disponible en el listado activo.`,
      confirmLabel: "Restaurar",
      color: "primary",
    },
  };

  const activeDialog = dialog ? dialogConfig[dialog] : null;

  return (
    <Stack spacing={3}>
      <UserStatusNotice usuario={usuario} />

      <Box component="dl" sx={{ m: 0, borderTop: 1, borderColor: "divider" }}>
        {details.map((row) => (
          <Box key={row.label} sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Stack direction="row" sx={{ py: 1.5, justifyContent: "space-between", gap: 2 }}>
              <Typography variant="body2" color="textSecondary" component="dt">
                {row.label}
              </Typography>
              <Typography variant="body2" component="dd" sx={{ m: 0, fontWeight: 500, textAlign: "right" }}>
                {row.value}
              </Typography>
            </Stack>
          </Box>
        ))}
      </Box>

      {perms.ownerLock && (
        <Alert severity="info" variant="standard">
          {perms.ownerLock}
        </Alert>
      )}

      {actions.length > 0 && (
        <Box>
          <SectionLabel>Acciones de cuenta</SectionLabel>
          <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
            {actions.map((action) => (
              <ActionRow
                key={action.key}
                title={action.title}
                description={action.description}
                buttonLabel={action.buttonLabel}
                color={action.color}
                disabled={busy}
                onClick={() => openDialog(action.key)}
              />
            ))}
          </Stack>
        </Box>
      )}

      <ConfirmDialog
        open={Boolean(activeDialog)}
        title={activeDialog?.title ?? ""}
        text={activeDialog?.text ?? ""}
        confirmLabel={activeDialog?.confirmLabel ?? "Confirmar"}
        color={activeDialog?.color ?? "primary"}
        loading={busy}
        onClose={closeDialog}
        onConfirm={handleConfirm}
      >
        {dialog === "suspender" && (
          <TextField
            label="Motivo (opcional)"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value.slice(0, MOTIVO_MAX_LENGTH))}
            fullWidth
            multiline
            minRows={2}
            size="small"
            disabled={busy}
            slotProps={{ htmlInput: { maxLength: MOTIVO_MAX_LENGTH } }}
            helperText={`${motivo.length}/${MOTIVO_MAX_LENGTH} caracteres`}
            sx={{ mt: 2 }}
          />
        )}
      </ConfirmDialog>
    </Stack>
  );
}
