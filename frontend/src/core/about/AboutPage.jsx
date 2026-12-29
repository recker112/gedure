/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import PageHeader from "../../components/ui/PageHeader";
import Section from "../../components/ui/Section";
import MarbeteTag from "../../components/ui/MarbeteTag";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { directivos } from "./directivos";
import { history, IDENTITY, MISSION, VISION } from "./identity";
import { SCHOOL } from "../../school";

const initials = (name) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

/** Línea de tiempo editorial en Lora con años en itálica y filetes limpios. */
function Timeline() {
  return (
    <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, position: "relative" }}>
      {history.map(({ year, title, text }, index) => (
        <Box
          component="li"
          key={year}
          sx={{
            position: "relative",
            pl: { xs: 3.5, sm: 0 },
            pb: index === history.length - 1 ? 0 : 4,
            display: { sm: "grid" },
            gridTemplateColumns: { sm: "110px 1fr" },
            columnGap: 4,
            "&::before": {
              content: '""',
              position: "absolute",
              left: { xs: 5, sm: 121 },
              top: 8,
              bottom: index === history.length - 1 ? "auto" : 0,
              height: index === history.length - 1 ? 0 : "auto",
              borderLeft: 1,
              borderColor: "divider",
            },
            "&::after": {
              content: '""',
              position: "absolute",
              left: { xs: 0, sm: 116 },
              top: 7,
              width: 11,
              height: 11,
              borderRadius: "50%",
              bgcolor: "primary.main",
              border: 2,
              borderColor: "background.paper",
            },
          }}
        >
          <Typography
            sx={{
              fontWeight: 600,
              fontStyle: "italic",
              fontSize: 23,
              color: "primary.main",
              textAlign: { sm: "right" },
              pr: { sm: 2 },
              lineHeight: 1.15,
            }}
          >
            {year}
          </Typography>
          <Box sx={{ pl: { sm: 2.5 } }}>
            <Typography variant="h6" component="h3" sx={{ fontSize: 18, mb: 0.5 }}>
              {title}
            </Typography>
            <Typography color="textSecondary" sx={{ fontSize: 14.5, lineHeight: 1.7 }}>
              {text}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export default function AboutPage() {
  useTitleHook("Nosotros");

  return (
    <>
      <PageHeader
        eyebrow="Nosotros"
        title={SCHOOL.fullName}
        description={`Enfocados en el estudio y la fe en ${SCHOOL.city} desde ${SCHOOL.founded}.`}
      />

      <Section id="identidad" eyebrow="Identidad" title="Una obra de la Iglesia al servicio de la comunidad">
        <Grid container spacing={{ xs: 3.5, md: 5 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2.25}>
              {IDENTITY.map((paragraph) => (
                <Typography key={paragraph.slice(0, 24)} color="textSecondary" sx={{ fontSize: 16, lineHeight: 1.75 }}>
                  {paragraph}
                </Typography>
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2.5}>
              <Box
                sx={{
                  bgcolor: "background.paper",
                  borderLeft: 3,
                  borderColor: "secondary.main",
                  borderRadius: "0 8px 8px 0",
                  p: { xs: 2.5, md: 3 },
                }}
              >
                <MarbeteTag color="secondary" holeColor="background.paper">
                  Misión
                </MarbeteTag>
                <Typography variant="h6" component="h3" sx={{ mt: 1.25, mb: 0.75, fontSize: 18 }}>
                  Formación integral y vocacional
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14.5, lineHeight: 1.7 }}>
                  {MISSION}
                </Typography>
              </Box>

              <Box
                sx={{
                  bgcolor: "background.paper",
                  borderLeft: 3,
                  borderColor: "primary.main",
                  borderRadius: "0 8px 8px 0",
                  p: { xs: 2.5, md: 3 },
                }}
              >
                <MarbeteTag color="primary" holeColor="background.paper">
                  Visión
                </MarbeteTag>
                <Typography variant="h6" component="h3" sx={{ mt: 1.25, mb: 0.75, fontSize: 18 }}>
                  Enseñanza humana y cristiana
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14.5, lineHeight: 1.7 }}>
                  {VISION}
                </Typography>
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Section>

      <Section id="historia" bg="paper" eyebrow="Reseña histórica" title="Nuestra historia" maxWidth="md">
        <Timeline />
      </Section>

      <Section
        id="directivos"
        eyebrow="Equipo"
        title="Directivos"
        subtitle="Las personas que dirigen y coordinan el día a día del colegio."
      >
        <Grid container spacing={2}>
          {directivos.map(({ name, role, photo }) => (
            <Grid key={name} size={{ xs: 12, sm: 6, md: 4 }}>
              <Box
                sx={{
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  p: 2.25,
                  bgcolor: "background.surface",
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  borderLeft: 3,
                  borderLeftColor: "transparent",
                  transition: "border-color 0.18s ease, background-color 0.18s ease",
                  "&:hover": {
                    borderLeftColor: "primary.main",
                    bgcolor: "action.hover",
                  },
                }}
              >
                <Avatar
                  src={photo ?? undefined}
                  alt={photo ? `Foto de ${name}` : undefined}
                  slotProps={{ img: { loading: "lazy", decoding: "async", width: 60, height: 60 } }}
                  sx={{
                    width: 60,
                    height: 60,
                    bgcolor: "primary.light",
                    color: "primary.main",
                    fontWeight: 600,
                    border: 1,
                    borderColor: "divider",
                  }}
                >
                  {initials(name)}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
                    {name}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                    {role}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Section>
    </>
  );
}
