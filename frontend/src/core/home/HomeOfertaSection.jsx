/**
 * MUI
 */
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import MarbeteTag from "../../components/ui/MarbeteTag";
import Section from "../../components/ui/Section";
import { baseStages, technicalMentions } from "./levels";

function StageRow({ title, description, range, accentColor = "primary.main" }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "flex-start", sm: "center" },
        justifyContent: "space-between",
        gap: { xs: 0.75, sm: 2 },
        px: 2,
        py: 2,
        borderLeft: 3,
        borderColor: "transparent",
        borderBottom: 1,
        borderBottomColor: "divider",
        transition: "border-color 0.18s ease, background-color 0.18s ease",
        "&:hover": {
          borderLeftColor: accentColor,
          bgcolor: "action.hover",
        },
      }}
    >
      <Box>
        <Typography variant="subtitle1" component="h4" sx={{ fontWeight: 600, fontSize: 17 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
          {description}
        </Typography>
      </Box>
      <Typography
        variant="body2"
        sx={{
          color: accentColor,
          fontWeight: 600,
          whiteSpace: "nowrap",
          fontSize: 13,
        }}
      >
        {range}
      </Typography>
    </Box>
  );
}

/**
 * Sección de oferta académica (Base Académica & Taller y Escuela Técnica A.P.E.P.) en la landing.
 */
export default function HomeOfertaSection() {
  return (
    <Section
      id="niveles"
      bg="paper"
      eyebrow="Oferta académica"
      title="Etapas educativas"
      subtitle="Acompañamos la trayectoria escolar desde Primaria hasta el título de Técnico Medio, cursando la mención desde 1.er hasta 6.º año."
      action={
        <Typography variant="body2" color="textSecondary">
          Primaria · Taller · Media Técnica (1.º–6.º)
        </Typography>
      }
    >
      <Grid container spacing={{ xs: 4, md: 5 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ borderTop: 2, borderColor: "text.primary", pt: 2 }}>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1.5 }}>
              <Typography variant="h6" component="h3" sx={{ fontSize: 19 }}>
                Base Académica &amp; Taller
              </Typography>
              <MarbeteTag color="primary" holeColor="background.paper">
                Formación inicial
              </MarbeteTag>
            </Stack>
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              {baseStages.map((stage) => (
                <StageRow key={stage.title} {...stage} accentColor="primary.main" />
              ))}
            </Box>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Box sx={{ borderTop: 2, borderColor: "secondary.main", pt: 2 }}>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
              <Typography variant="h6" component="h3" sx={{ fontSize: 19 }}>
                Escuela Técnica A.P.E.P.
              </Typography>
              <MarbeteTag color="secondary" holeColor="background.paper">
                1.º a 6.º año · Con pasantías
              </MarbeteTag>
            </Stack>
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              {technicalMentions.map((mention) => (
                <StageRow key={mention.title} {...mention} accentColor="secondary.main" />
              ))}
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Section>
  );
}
