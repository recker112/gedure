/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

/**
 * Components
 */
import MarbeteTag from "../../components/ui/MarbeteTag";
import Section from "../../components/ui/Section";
import { MISSION, VISION } from "../about/identity";

const MILESTONES = [
  { year: "1966", title: "Centro Taller", desc: "El Padre Venancio Azpiroz funda el Centro Taller «La Candelaria» en Turmero." },
  { year: "1984", title: "Liceo La Candelaria", desc: "Inicia actividades en la Casa Parroquial con dos secciones de 7.º grado." },
  { year: "2017", title: "Escuela Técnica 1.º–6.º", desc: "Toda la etapa media pasa a ser Escuela Técnica con Informática, Contabilidad y Administración Financiera." },
  { year: "2023", title: "Complejo Educativo", desc: "Actualización curricular a Telemática, Administración y Contabilidad junto a Educación Primaria." },
];

const PILLARS = [
  { num: "01", title: "Formación integral", text: "Desarrollo académico, humano y espiritual de cada estudiante." },
  { num: "02", title: "Fe católica", text: "Valores cristianos de la mano de la Parroquia Nuestra Señora de Candelaria." },
  { num: "03", title: "Educación para el trabajo", text: "Filosofía A.P.E.P.: talleres y menciones técnicas desde 1.er año." },
  { num: "04", title: "Pasantías", text: "En 6.º año, los futuros Técnicos Medios se inician en el campo laboral." },
];

/**
 * Cinta cronológica e identidad institucional (pilares, misión y visión) de la landing.
 */
export default function HomeIdentitySection() {
  return (
    <>
      {/* Cinta cronológica */}
      <Box
        component="section"
        aria-label="Hitos históricos"
        sx={{
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          py: 3.5,
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={2.5}>
            {MILESTONES.map(({ year, title, desc }) => (
              <Grid key={year} size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{ borderLeft: 2, borderColor: "primary.main", pl: 1.75 }}>
                  <Typography
                    component="div"
                    sx={{ fontSize: 24, fontStyle: "italic", fontWeight: 600, color: "primary.main", lineHeight: 1.1 }}
                  >
                    {year}
                  </Typography>
                  <Typography sx={{ fontSize: 14.5, fontWeight: 600, mt: 0.5, mb: 0.25 }}>
                    {title}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ fontSize: 13 }}>
                    {desc}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Quiénes somos: pilares sin cajas + notas editoriales de Misión y Visión */}
      <Section
        id="presentacion"
        eyebrow="Quiénes somos"
        title="Educar para la vida y para el trabajo"
        action={
          <Button component={Link} to="/nosotros" endIcon={<ArrowForwardIcon />}>
            Nuestra historia
          </Button>
        }
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
            borderTop: 1,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {PILLARS.map(({ num, title, text }, idx) => (
            <Box
              key={num}
              component="article"
              sx={{
                p: { xs: 2.5, md: 3 },
                borderRight: {
                  xs: 0,
                  sm: idx % 2 === 0 ? 1 : 0,
                  md: idx < PILLARS.length - 1 ? 1 : 0,
                },
                borderBottom: {
                  xs: idx < PILLARS.length - 1 ? 1 : 0,
                  sm: idx < 2 ? 1 : 0,
                  md: 0,
                },
                borderColor: "divider",
              }}
            >
              <Typography
                component="span"
                sx={{
                  display: "block",
                  fontSize: 12,
                  letterSpacing: "0.2em",
                  color: "primary.main",
                  fontWeight: 600,
                  mb: 1,
                }}
              >
                {num}
              </Typography>
              <Typography variant="h6" component="h3" sx={{ fontSize: 17, mb: 0.75 }}>
                {title}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {text}
              </Typography>
            </Box>
          ))}
        </Box>

        <Grid container spacing={3.5} sx={{ mt: 4.5 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box
              sx={{
                height: "100%",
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
              <Typography variant="h6" component="h3" sx={{ mt: 1.25, mb: 1, fontSize: 19 }}>
                Formación integral y vocacional
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14.5, lineHeight: 1.7 }}>
                {MISSION}
              </Typography>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Box
              sx={{
                height: "100%",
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
              <Typography variant="h6" component="h3" sx={{ mt: 1.25, mb: 1, fontSize: 19 }}>
                Enseñanza humana y cristiana
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14.5, lineHeight: 1.7 }}>
                {VISION}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Section>
    </>
  );
}
