/**
 * MUI
 */
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";

/**
 * Assets
 */
import crest from "../../assets/img/escudo.webp";

/**
 * Escudo del colegio (C.E.P. APEP La Candelaria, Turmero 1984). El escudo
 * tiene fondo blanco sólido en su interior y exterior transparente; en modo
 * oscuro o sobre fondos oscuros (`inverted`) se añade una sombra sutil.
 */
export default function Crest({ height = 48, inverted = false, decorative = false, sx }) {
  const theme = useTheme();
  const darkSurface = inverted || theme.palette.mode === "dark";

  return (
    <Box
      component="img"
      src={crest}
      alt={decorative ? "" : "Escudo del C.E.P. APEP La Candelaria"}
      width={Math.round(height * 0.81)}
      height={height}
      decoding="async"
      sx={{
        display: "block",
        objectFit: "contain",
        ...(darkSurface ? { filter: "drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35))" } : {}),
        ...sx,
      }}
    />
  );
}
