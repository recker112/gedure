/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

/**
 * Components
 */
import GedureLogo from "../brand/GedureLogo";
import { sessionLabel, useSessionNav } from "../../hooks/auth/useSessionNav";

/**
 * Botón de acceso de la barra pública y del menú móvil.
 * - Sin sesión: botón primario compacto con el marbete de Gedure («Iniciar sesión» -> /auth).
 * - Con sesión o 2FA pendiente: botón editorial de una sola línea sobre `background.surface`
 *   con el marbete de Gedure y flecha (-> /gedure o /auth/2fa). Con `showName` (menú móvil)
 *   añade el nombre debajo sin saturar la barra superior.
 */
export default function SessionButton({ onClick, size, showName = false, sx }) {
  const { status, to, name } = useSessionNav();
  const label = sessionLabel(status);
  const showUser = status !== "guest";

  if (!showUser) {
    return (
      <Button
        component={Link}
        to={to}
        onClick={onClick}
        variant="contained"
        size={size}
        startIcon={<GedureLogo iconOnly variant="en-boton" height={17} decorative />}
        sx={[{ px: 2, minHeight: 38, whiteSpace: "nowrap" }, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        {label}
      </Button>
    );
  }

  const button = (
    <Button
      component={Link}
      to={to}
      onClick={onClick}
      variant="outlined"
      size={size}
      aria-label={name ? `${label} (${name})` : undefined}
      startIcon={<GedureLogo iconOnly height={19} decorative />}
      endIcon={<ArrowForwardIcon sx={{ fontSize: "16px !important", color: "primary.main" }} />}
      sx={[
        {
          px: 1.75,
          minHeight: 38,
          borderColor: "divider",
          bgcolor: "background.surface",
          color: "text.primary",
          whiteSpace: "nowrap",
          "&:hover": {
            borderColor: "primary.main",
            bgcolor: "primary.light",
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {showName && name ? (
        <Box component="span" sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.2, textAlign: "left" }}>
          <span>{label}</span>
          <Box component="span" sx={{ fontSize: 11.5, fontWeight: 400, color: "text.secondary", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {name}
          </Box>
        </Box>
      ) : (
        label
      )}
    </Button>
  );

  if (!showName && name) {
    return (
      <Tooltip title={`Sesión activa: ${name}`} arrow>
        {button}
      </Tooltip>
    );
  }

  return button;
}
