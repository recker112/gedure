/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";

/**
 * Hooks
 */
import { usePushSubscription } from "../../hooks/push/usePushSubscription";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

const PUSH_STATUS_META = {
  on: {
    chip: "Activadas",
    color: "success",
    variant: "filled",
    description: "Este dispositivo recibirá avisos del sistema incluso cuando cierres la pestaña.",
  },
  off: {
    chip: "Desactivadas",
    color: "default",
    variant: "outlined",
    description: "Activa las alertas en este navegador para enterarte de novedades con la pestaña cerrada.",
  },
  denied: {
    chip: "Bloqueadas",
    color: "warning",
    variant: "outlined",
    description: "El permiso de notificaciones está bloqueado en este navegador. Habilítalo en la configuración del sitio para activarlas.",
  },
  "ios-install": {
    chip: "Requiere instalar app",
    color: "info",
    variant: "outlined",
    description: "En iPhone y iPad, pulsa Compartir y luego «Añadir a pantalla de inicio» para poder activar las notificaciones push.",
  },
  unsupported: {
    chip: "No compatible",
    color: "default",
    variant: "outlined",
    description: "Este navegador no admite notificaciones push.",
  },
  unconfigured: {
    chip: "No disponible",
    color: "default",
    variant: "outlined",
    description: "El servidor aún no tiene configuradas las claves de notificaciones push (VAPID).",
  },
};

/**
 * Sección de suscripción Web Push por dispositivo dentro de Preferencias.
 */
export default function PushPrefsSection() {
  const push = usePushSubscription();
  const pushMeta = PUSH_STATUS_META[push.status] ?? PUSH_STATUS_META.off;
  const pushSwitchDisabled = push.busy || !["on", "off"].includes(push.status);

  return (
    <Box sx={CARD_SX}>
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
          <NotificationsActiveOutlinedIcon fontSize="small" color="action" />
          <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
            Notificaciones push (navegador)
          </Typography>
          <Chip
            size="small"
            label={pushMeta.chip}
            color={pushMeta.color}
            variant={pushMeta.variant}
          />
        </Stack>
        <Typography variant="body2" color="textSecondary">
          {pushMeta.description}
        </Typography>
        <FormControlLabel
          control={
            <Switch
              checked={push.status === "on"}
              disabled={pushSwitchDisabled}
              onChange={(event) => {
                if (event.target.checked) push.enable();
                else push.disable();
              }}
            />
          }
          label="Activar notificaciones push en este dispositivo"
        />
      </Stack>
    </Box>
  );
}
