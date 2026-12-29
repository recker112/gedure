/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import InstallDesktopOutlinedIcon from "@mui/icons-material/InstallDesktopOutlined";

/**
 * Hooks
 */
import { usePwaInstall } from "../../hooks/pwa/usePwaInstall";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

/**
 * Sección de instalación de la aplicación PWA dentro de Preferencias.
 */
export default function PwaInstallSection() {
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

  return (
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
  );
}
