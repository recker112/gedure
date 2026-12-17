/**
 * MUI
 */
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "./SectionLabel";

const BACKGROUNDS = {
  default: "background.default",
  paper: "background.paper",
  tint: "primary.light",
};

/**
 * Bloque editorial de página: <section> con cabecera con filete `1px solid
 * text.primary` (estética BluLabel), antetítulo, h2 y acción opcional a la
 * derecha.
 */
export default function Section({
  id,
  eyebrow,
  title,
  subtitle,
  action,
  bg = "default",
  maxWidth = "lg",
  ruled = true,
  children,
}) {
  const headingId = `${id}-titulo`;
  const isPaper = bg === "paper" || bg === "tint";

  return (
    <Box
      component="section"
      id={id}
      aria-labelledby={headingId}
      sx={{
        bgcolor: BACKGROUNDS[bg] ?? "background.default",
        borderTop: isPaper ? 1 : 0,
        borderBottom: isPaper ? 1 : 0,
        borderColor: "divider",
        py: { xs: 6, md: 8 },
      }}
    >
      <Container maxWidth={maxWidth}>
        <Box
          sx={{
            display: "flex",
            alignItems: { xs: "flex-start", sm: "flex-end" },
            justifyContent: "space-between",
            flexDirection: { xs: "column", sm: "row" },
            gap: 2,
            pb: ruled ? 2 : 0,
            mb: { xs: 3.5, md: 4.5 },
            borderBottom: ruled ? 1 : 0,
            borderColor: "text.primary",
          }}
        >
          <Box>
            {eyebrow && <SectionLabel>{eyebrow}</SectionLabel>}
            <Typography id={headingId} variant="h3" component="h2" sx={{ fontSize: { xs: 25, md: 32 }, lineHeight: 1.15 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography color="textSecondary" sx={{ mt: 1, maxWidth: 660, fontSize: 16 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Box>
        {children}
      </Container>
    </Box>
  );
}
