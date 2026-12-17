/**
 * MUI
 */
import Box from "@mui/material/Box";

const TONES = {
  default: {
    solid: { bg: "text.primary", fg: "background.paper" },
    soft: { bg: "action.selected", fg: "text.primary" },
  },
  ...Object.fromEntries(
    ["primary", "secondary", "success", "info", "warning", "error"].map((key) => [
      key,
      {
        solid: { bg: `${key}.main`, fg: `${key}.contrastText` },
        soft: { bg: `${key}.light`, fg: `${key}.dark` },
      },
    ]),
  ),
};

/**
 * Etiqueta de marca de Gedure ("Marbete Escolar"): evolución editorial de
 * NewsTag con punta biselada de expediente y ojal perforado a la izquierda.
 *
 * `holeColor` debe coincidir con la superficie de fondo (p. ej. "background.paper"
 * o "background.surface") para que el ojal luzca perforado.
 */
export default function MarbeteTag({
  holeColor = "background.paper",
  color = "primary",
  variant = "solid",
  sx,
  children,
  ...rest
}) {
  const tone = (TONES[color] ?? TONES.primary)[variant === "soft" ? "soft" : "solid"];

  return (
    <Box
      component="span"
      {...rest}
      sx={[
        {
          fontWeight: 600,
          textTransform: "uppercase",
          fontSize: 9.5,
          lineHeight: 1,
          letterSpacing: ".16em",
          whiteSpace: "nowrap",
          display: "inline-flex",
          alignItems: "center",
          position: "relative",
          p: "5.5px 10px 5.5px 16px",
          clipPath: "polygon(6px 0, 100% 0, 100% 100%, 6px 100%, 0 65%, 0 35%)",
          borderRadius: "0 3px 3px 0",
          bgcolor: tone.bg,
          color: tone.fg,
          "&::before": {
            content: '""',
            position: "absolute",
            left: 6.5,
            top: "50%",
            width: 4,
            height: 4,
            mt: "-2px",
            borderRadius: "50%",
            bgcolor: holeColor,
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}
