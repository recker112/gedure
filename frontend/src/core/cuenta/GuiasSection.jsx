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
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useTour } from "../../hooks/tour/useTour";
import { handleQueryError } from "../../store/services/ReduxDefault";
import { useResetToursMutation } from "../../store/services/tours/toursApi";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Sección de guías interactivas dentro de la pestaña Preferencias.
 */
export default function GuiasSection() {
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
    <>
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
    </>
  );
}
