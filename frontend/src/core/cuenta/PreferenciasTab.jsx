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
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import InstallDesktopOutlinedIcon from "@mui/icons-material/InstallDesktopOutlined";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { usePushSubscription } from "../../hooks/push/usePushSubscription";
import { usePwaInstall } from "../../hooks/pwa/usePwaInstall";
import { useTour } from "../../hooks/tour/useTour";
import { useResetToursMutation } from "../../modules/comunicacion/api/comunicacionApi";
import { playNotificationSound } from "../../notifications/notificationSound";
import {
  selectNotificationSound,
  updateUserConfig,
} from "../../store/reducers/user/configReducer";
import { handleQueryError } from "../../store/services/ReduxDefault";
import AppearancePanel from "../panel/AppearancePanel";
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
 * Pestaña Preferencias de Mi cuenta: apariencia visual, guías interactivas,
 * preferencias de notificaciones y suscripción Web Push por dispositivo.
 */
export default function PreferenciasTab() {
  const dispatch = useDispatch();
  const soundEnabled = useSelector(selectNotificationSound);
  const [resetOpen, setResetOpen] = useState(false);
  const [updatingKey, setUpdatingKey] = useState(null);

  const push = usePushSubscription();
  const pushMeta = PUSH_STATUS_META[push.status] ?? PUSH_STATUS_META.off;
  const pushSwitchDisabled =
    push.busy || !["on", "off"].includes(push.status);

  const pwa = usePwaInstall();
  const pwaMeta = pwa.isInstalled
    ? {
        chip: "Instalada",
        color: "success",
        variant: "filled",
        description: "Gedure está instalada como aplicación en este dispositivo.",
      }
    : pwa.canPrompt
      ? {
          chip: "Disponible",
          color: "primary",
          variant: "outlined",
          description: "Instala Gedure en este dispositivo para acceder más rápido desde tu pantalla de inicio.",
        }
      : pwa.isIosInstallable
        ? {
            chip: "Instalación manual",
            color: "info",
            variant: "outlined",
            description: "En iPhone y iPad, pulsa Compartir y luego «Añadir a pantalla de inicio».",
          }
        : {
            chip: "Navegador",
            color: "default",
            variant: "outlined",
            description: "Puedes usar Gedure desde el navegador o instalarla cuando esté disponible en este equipo.",
          };

  const { available: tours, isSeen, start: startTour } = useTour();
  const [resetTours, { isLoading: resetting }] = useResetToursMutation();
  const {
    data: notifPrefs = [],
    isLoading: notifLoading,
    isError: notifError,
    refetch: refetchNotifPrefs,
  } = useGetNotificacionesPreferenciasQuery();
  const [updateNotifPrefs] = useUpdateNotificacionesPreferenciasMutation();

  const seenCount = tours.filter((tour) => isSeen(tour.key)).length;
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

  const handleResetTours = async () => {
    try {
      await resetTours().unwrap();
      setResetOpen(false);
      notify.success("Se reiniciaron tus guías interactivas.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  return (
    <Stack spacing={3}>
      <Box sx={CARD_SX}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
          Apariencia
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25, mb: 1.5 }}>
          Personaliza el modo de color y el tema del panel en este dispositivo.
        </Typography>
        <Divider />
        <Box sx={{ mx: -2, mt: 0.5 }}>
          <AppearancePanel />
        </Box>
      </Box>

      <Box sx={CARD_SX}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
                Guías interactivas
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                {tours.length > 0
                  ? `${seenCount} de ${tours.length} ${tours.length === 1 ? "guía vista" : "guías vistas"}.`
                  : "No hay guías disponibles para tu cuenta en este dispositivo."}
              </Typography>
            </Box>

            {tours.length > 0 && (
              <Button
                size="small"
                color="inherit"
                variant="outlined"
                startIcon={<RestartAltIcon />}
                onClick={() => setResetOpen(true)}
                sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
              >
                Reiniciar guías
              </Button>
            )}
          </Stack>

          {tours.length > 0 && (
            <>
              <Divider />
              <Stack divider={<Divider />} spacing={0}>
                {tours.map((tour) => {
                  const seen = isSeen(tour.key);
                  return (
                    <Stack
                      key={tour.key}
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1.5}
                      sx={{ py: 1.5, justifyContent: "space-between", alignItems: { sm: "center" } }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {tour.title}
                          </Typography>
                          <Chip
                            size="small"
                            label={seen ? "Vista" : "Pendiente"}
                            color={seen ? "success" : "default"}
                            variant={seen ? "filled" : "outlined"}
                          />
                        </Stack>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
                          {tour.description}
                        </Typography>
                      </Box>

                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PlayArrowOutlinedIcon />}
                        onClick={() => startTour(tour.key)}
                        sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
                      >
                        {seen ? "Repetir guía" : "Iniciar guía"}
                      </Button>
                    </Stack>
                  );
                })}
              </Stack>
            </>
          )}
        </Stack>
      </Box>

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

      <Box sx={CARD_SX}>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <InstallDesktopOutlinedIcon fontSize="small" color="action" />
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Aplicación (PWA)
            </Typography>
            <Chip
              size="small"
              label={pwaMeta.chip}
              color={pwaMeta.color}
              variant={pwaMeta.variant}
            />
          </Stack>
          <Typography variant="body2" color="textSecondary">
            {pwaMeta.description}
          </Typography>
          {pwa.canPrompt && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<InstallDesktopOutlinedIcon />}
              disabled={pwa.installing}
              onClick={pwa.promptInstall}
              sx={{ alignSelf: "flex-start" }}
            >
              {pwa.installing ? "Instalando..." : "Instalar aplicación"}
            </Button>
          )}
        </Stack>
      </Box>

      <ConfirmDialog
        open={resetOpen}
        title="Reiniciar guías interactivas"
        text="Todas las guías volverán a figurar como pendientes para que puedas recorrerlas nuevamente."
        confirmLabel="Reiniciar"
        color="primary"
        loading={resetting}
        onConfirm={handleResetTours}
        onClose={() => setResetOpen(false)}
      />
    </Stack>
  );
}
