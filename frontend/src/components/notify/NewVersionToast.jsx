/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import SystemUpdateAltIcon from "@mui/icons-material/SystemUpdateAlt";

/**
 * Utils
 */
import { cacheBustedPageUrl } from "../utils/appVersion";

/**
 * Toast persistente de "hay una nueva versión" (`notify.newVersion`). Usa el
 * mismo `Alert` de MUI que `NotifyAlert` para seguir el tema.
 * Sin botón de cerrar a propósito: permanece visible hasta recargar.
 */
export default function NewVersionToast() {
  return (
    <Alert
      variant="filled"
      severity="info"
      icon={<SystemUpdateAltIcon />}
      action={
        <Button
          color="inherit"
          size="small"
          sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          onClick={() =>
            window.location.replace(
              cacheBustedPageUrl(window.location, Date.now()),
            )
          }
        >
          Recargar
        </Button>
      }
      sx={{
        width: "100%",
        boxShadow: 1,
        alignItems: "center",
        flexWrap: "wrap",
        "& .MuiAlert-message": { flex: "1 1 10rem", minWidth: 0 },
        "& .MuiAlert-action": {
          flexShrink: 0,
          ml: "auto",
          pl: 1,
          whiteSpace: "nowrap",
        },
      }}
    >
      Hay una nueva versión de Gedure
    </Alert>
  );
}
