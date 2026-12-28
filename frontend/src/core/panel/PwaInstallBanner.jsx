/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import InstallDesktopOutlinedIcon from "@mui/icons-material/InstallDesktopOutlined";
import InstallMobileOutlinedIcon from "@mui/icons-material/InstallMobileOutlined";

/**
 * Hooks
 */
import { usePwaInstall } from "../../hooks/pwa/usePwaInstall";

/**
 * Banner editorial discreto para instalar Gedure como aplicación (PWA).
 * Solo aparece en el inicio del panel cuando el navegador admite instalación
 * (o en iOS Safari fuera de `standalone`) y no fue descartado recientemente.
 */
export default function PwaInstallBanner() {
  const {
    isInstalled,
    canPrompt,
    isIosInstallable,
    dismissed,
    installing,
    promptInstall,
    dismiss,
  } = usePwaInstall();

  if (isInstalled || dismissed || (!canPrompt && !isIosInstallable)) {
    return null;
  }

  return (
    <Box
      role="region"
      aria-label="Instalar aplicación"
      sx={{
        mb: 3,
        p: 2,
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", minWidth: 0 }}>
          {isIosInstallable ? (
            <InstallMobileOutlinedIcon color="primary" sx={{ mt: 0.25, flexShrink: 0 }} aria-hidden />
          ) : (
            <InstallDesktopOutlinedIcon color="primary" sx={{ mt: 0.25, flexShrink: 0 }} aria-hidden />
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Instala Gedure en este dispositivo
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              {isIosInstallable
                ? "Pulsa Compartir y luego «Añadir a pantalla de inicio» para abrirla como aplicación y recibir notificaciones."
                : "Accede más rápido desde tu pantalla de inicio y mantén el panel a mano."}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignSelf: { xs: "stretch", sm: "center" } }}>
          {canPrompt ? (
            <>
              <Button size="small" color="inherit" onClick={dismiss} disabled={installing}>
                Ahora no
              </Button>
              <Button size="small" variant="contained" onClick={promptInstall} disabled={installing}>
                {installing ? "Instalando..." : "Instalar"}
              </Button>
            </>
          ) : (
            <Button size="small" color="inherit" onClick={dismiss}>
              Entendido
            </Button>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}
