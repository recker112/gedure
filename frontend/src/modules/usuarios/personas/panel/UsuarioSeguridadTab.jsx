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
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useSeguridadActions } from "../hooks/useSeguridadActions";
import { formatDateTime } from "../../permisos/permissionLabels";
import { MOTIVO_MAX_LENGTH } from "../../rules";
import { getSeguridadActions, getSeguridadDialog } from "../seguridadActions";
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
  const { runAction, busy } = useSeguridadActions(usuario.id);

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
    try {
      await runAction(dialog, { motivo });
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

  const actions = getSeguridadActions(perms);
  const activeDialog = getSeguridadDialog(dialog, usuario);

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
