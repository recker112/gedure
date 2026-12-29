/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import AppearancePanel from "../panel/AppearancePanel";
import GuiasSection from "./GuiasSection";
import NotificacionesPrefsSection from "./NotificacionesPrefsSection";
import PushPrefsSection from "./PushPrefsSection";
import PwaInstallSection from "./PwaInstallSection";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Pestaña Preferencias de Mi cuenta: apariencia visual, guías interactivas,
 * preferencias de notificaciones, suscripción Web Push e instalación PWA.
 */
export default function PreferenciasTab() {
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

      <GuiasSection />

      <NotificacionesPrefsSection />

      <PushPrefsSection />

      <PwaInstallSection />
    </Stack>
  );
}
