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

/**
 * Cabecera editorial plana de las páginas interiores: sobre `background.paper`
 * con filete inferior nítido `1px solid text.primary`, sin gradientes.
 */
export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <Box
      component="header"
      sx={{
        py: { xs: 5, md: 7 },
        bgcolor: "background.paper",
        borderBottom: 1,
        borderColor: "text.primary",
      }}
    >
      <Container maxWidth="lg">
        {eyebrow && <SectionLabel>{eyebrow}</SectionLabel>}
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: 32, sm: 42, md: 48 }, lineHeight: 1.1 }}>
          {title}
        </Typography>
        {description && (
          <Typography color="textSecondary" sx={{ mt: 1.75, maxWidth: 680, fontSize: { xs: 16, md: 18 }, lineHeight: 1.65 }}>
            {description}
          </Typography>
        )}
        {children}
      </Container>
    </Box>
  );
}
