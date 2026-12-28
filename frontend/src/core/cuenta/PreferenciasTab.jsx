/**
 * React
 */
import { useState } from "react";

/**
 * Redux
 */
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useTour } from "../../hooks/tour/useTour";
import { useResetToursMutation } from "../../modules/comunicacion/api/comunicacionApi";
import { handleQueryError } from "../../store/services/ReduxDefault";
import AppearancePanel from "../panel/AppearancePanel";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Pestaña Preferencias de Mi cuenta: apariencia visual, guías interactivas y
 * espacio reservado para notificaciones push del navegador (Fase 9).
 */
export default function PreferenciasTab() {
  const dispatch = useDispatch();
  const [resetOpen, setResetOpen] = useState(false);

  const { available: tours, isSeen, start: startTour } = useTour();
  const [resetTours, { isLoading: resetting }] = useResetToursMutation();

  const seenCount = tours.filter((tour) => isSeen(tour.key)).length;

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
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <NotificationsActiveOutlinedIcon fontSize="small" color="action" />
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Notificaciones push (navegador)
            </Typography>
            <Chip size="small" label="Próximamente" variant="outlined" />
          </Stack>
          <Typography variant="body2" color="textSecondary">
            Las notificaciones push en el navegador (Web Push / PWA) estarán disponibles en la Fase 9 para avisarte incluso con la pestaña cerrada.
          </Typography>
          <FormControlLabel
            control={<Switch disabled checked={false} />}
            label="Activar notificaciones push en este dispositivo"
          />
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
