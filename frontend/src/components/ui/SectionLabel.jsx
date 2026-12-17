/**
 * MUI
 */
import Typography from "@mui/material/Typography";

/**
 * Micro-etiqueta editorial en mayúsculas espaciadas (heredada de BluLabel).
 */
export default function SectionLabel({ children, sx, ...rest }) {
  return (
    <Typography
      component="p"
      variant="overline"
      color="textSecondary"
      {...rest}
      sx={[
        {
          display: "block",
          mb: 1,
          fontSize: 11.5,
          fontWeight: 500,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Typography>
  );
}
