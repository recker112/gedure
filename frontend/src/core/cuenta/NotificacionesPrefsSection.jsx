/**
 * React
 */
import { useState } from "react";

/**
 * Redux
 */
import { useDispatch, useSelector } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import { playNotificationSound } from "../../notifications/notificationSound";
import {
  selectNotificationSound,
  updateUserConfig,
} from "../../store/reducers/user/configReducer";
import {
  useGetNotificacionesPreferenciasQuery,
  useUpdateNotificacionesPreferenciasMutation,
} from "./cuentaApi";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Sección de preferencias de notificaciones y sonido dentro de Preferencias.
 */
export default function NotificacionesPrefsSection() {
  const dispatch = useDispatch();
  const soundEnabled = useSelector(selectNotificationSound);
  const [updatingKey, setUpdatingKey] = useState(null);

  const {
    data: notifPrefs = [],
    isLoading: notifLoading,
    isError: notifError,
    refetch: refetchNotifPrefs,
  } = useGetNotificacionesPreferenciasQuery();
  const [updateNotifPrefs] = useUpdateNotificacionesPreferenciasMutation();

  const gestionItems = notifPrefs.filter((item) => item.grupo === "gestion");
  const personalItems = notifPrefs.filter((item) => item.grupo === "personal");
  const showGroupHeaders = gestionItems.length > 0 && personalItems.length > 0;

  const handleToggleNotif = async (type, checked) => {
    setUpdatingKey(type);
    try {
      await updateNotifPrefs({ [type]: checked }).unwrap();
    } catch {
      // El rollback y el toast los gestiona updateNotificacionesPreferencias.
    } finally {
      setUpdatingKey(null);
    }
  };

  const renderNotifGroup = (items, heading) => (
    <Box>
      {showGroupHeaders && heading && (
        <Typography
          variant="overline"
          color="textSecondary"
          sx={{ display: "block", fontWeight: 600, letterSpacing: "0.08em", mb: 0.5 }}
        >
          {heading}
        </Typography>
      )}
      <Stack divider={<Divider />} spacing={0}>
        {items.map((item) => (
          <Stack
            key={item.type}
            direction="row"
            spacing={2}
            sx={{ py: 1.5, justifyContent: "space-between", alignItems: "center" }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                {item.label}
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
                {item.description}
              </Typography>
            </Box>
            <Switch
              checked={Boolean(item.enabled)}
              disabled={updatingKey === item.type}
              slotProps={{ input: { "aria-label": item.label } }}
              onChange={(event) => handleToggleNotif(item.type, event.target.checked)}
              sx={{ flexShrink: 0 }}
            />
          </Stack>
        ))}
      </Stack>
    </Box>
  );

  const handleToggleSound = (checked) => {
    dispatch(updateUserConfig({ key: "notificationSound", value: checked }));
    if (checked) {
      playNotificationSound({ force: true });
      notify.info("Sonido de notificaciones activado en este dispositivo.");
    } else {
      notify.info("Sonido de notificaciones desactivado en este dispositivo.");
    }
  };

  const handleTestSound = () => {
    playNotificationSound({ force: true });
    notify.info("Así sonarán tus nuevas notificaciones.");
  };

  return (
    <Box sx={CARD_SX}>
      <Stack spacing={2}>
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <NotificationsOutlinedIcon fontSize="small" color="action" />
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Notificaciones
            </Typography>
          </Stack>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
            Elige qué avisos quieres recibir en la campana y en tiempo real.
          </Typography>
        </Box>

        <Divider />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ py: 0.5, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Sonido de notificaciones
            </Typography>
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
              Reproduce un tono suave en este dispositivo cuando llegue una notificación en tiempo real.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
            {soundEnabled && (
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                startIcon={<VolumeUpOutlinedIcon fontSize="small" />}
                onClick={handleTestSound}
              >
                Probar
              </Button>
            )}
            <Switch
              checked={soundEnabled}
              slotProps={{ input: { "aria-label": "Sonido de notificaciones" } }}
              onChange={(event) => handleToggleSound(event.target.checked)}
            />
          </Stack>
        </Stack>

        <Divider />

        {notifLoading ? (
          <Stack spacing={1.5}>
            <Skeleton variant="rounded" height={42} />
            <Skeleton variant="rounded" height={42} />
          </Stack>
        ) : notifError ? (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
          >
            <Typography variant="body2" color="textSecondary">
              No se pudieron cargar tus preferencias de notificaciones.
            </Typography>
            <Button size="small" variant="outlined" onClick={refetchNotifPrefs} sx={{ alignSelf: "flex-start" }}>
              Reintentar
            </Button>
          </Stack>
        ) : notifPrefs.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No hay notificaciones configurables para tu cuenta.
          </Typography>
        ) : (
          <Stack spacing={2.5}>
            {gestionItems.length > 0 && renderNotifGroup(gestionItems, "Gestión administrativa")}
            {personalItems.length > 0 && renderNotifGroup(personalItems, "Avisos personales")}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
