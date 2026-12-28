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
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

/**
 * Components
 */
import Section from "../../components/ui/Section";
import MarbeteTag from "../../components/ui/MarbeteTag";
import GedureLogo from "../../components/brand/GedureLogo";
import { formatDateRange } from "../../components/utils/dates";
import { useSessionNav } from "../../hooks/auth/useSessionNav";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { useGetPreseleccionActivaQuery } from "../../modules/preseleccion/api/preseleccionApi";
import { useGetPublicNoticiasQuery } from "../../store/services/publico/publicoApi";
import HomeHero from "./HomeHero";
import NewsCard from "../news/NewsCard";
import { baseStages, technicalMentions } from "./levels";
import { MISSION, VISION } from "../about/identity";

const MILESTONES = [
  { year: "1959", title: "Origen de la A.P.E.P.", desc: "Nace la visión de enseñar un oficio para el progreso juvenil." },
  { year: "1984", title: "Liceo La Candelaria", desc: "Inicia actividades en la Casa Parroquial con dos secciones de 7.º grado." },
  { year: "2017", title: "Escuela Técnica 1.º–6.º", desc: "Se consolidan las menciones Telemática, Administración y Contabilidad." },
  { year: "2018", title: "Educación Primaria", desc: "Se abre 1.er grado para acompañar la trayectoria escolar completa." },
];

const PILLARS = [
  { num: "01", title: "Formación integral", text: "Desarrollo académico, humano y espiritual de cada estudiante." },
  { num: "02", title: "Fe católica", text: "Valores cristianos de la mano de la Parroquia Nuestra Señora de Candelaria." },
  { num: "03", title: "Educación para el trabajo", text: "Filosofía A.P.E.P.: talleres y menciones técnicas desde 1.er año." },
  { num: "04", title: "Pasantías", text: "En 6.º año, los futuros Técnicos Medios se inician en el campo laboral." },
];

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

export default function HomePage() {
  useTitleHook(null);
  const session = useSessionNav();
  const { data: newsResponse, isLoading: newsLoading, isError: newsError } = useGetPublicNoticiasQuery({ per_page: 3 });
  const { data: convocatoriaActiva } = useGetPreseleccionActivaQuery();
  const featuredNews = newsResponse?.data ?? [];
  const gedureTo = session.status === "guest" ? "/auth" : session.to;
  const gedureLabel =
    session.status === "guest"
      ? "Entrar a Gedure"
      : session.status === "member"
        ? "Ir a Gedure"
        : "Continuar verificación";

  return (
    <>
      <HomeHero />

      {/* Cinta cronológica (Variante 2) */}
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

      {/* Quiénes somos: pilares sin cajas + notas editoriales de Misión y Visión (Variante 1) */}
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

      {/* Oferta académica: Primaria + Taller y Media Técnica 1.º a 6.º año (combinación V1 + V2) */}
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

      {/* Convocatoria de preselección abierta (condicional) */}
      {convocatoriaActiva?.acepta_solicitudes && (
        <Box
          component="section"
          aria-labelledby="preseleccion-cta-titulo"
          sx={{
            py: { xs: 4, md: 5 },
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Container maxWidth="lg">
            <Box
              sx={{
                p: { xs: 3, md: 4 },
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderLeft: 4,
                borderLeftColor: "secondary.main",
                borderRadius: 1,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
                gap: 3,
                alignItems: "center",
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <MarbeteTag color="secondary" holeColor="background.surface">
                  Preselección abierta
                </MarbeteTag>
                <Typography id="preseleccion-cta-titulo" variant="h5" component="h2" sx={{ mt: 1.25, mb: 0.75 }}>
                  {convocatoriaActiva.titulo}
                </Typography>
                <Typography color="textSecondary" sx={{ fontSize: 15 }}>
                  {convocatoriaActiva.periodo_escolar?.nombre ? `Periodo ${convocatoriaActiva.periodo_escolar.nombre}` : "Postulaciones de nuevos ingresos"}
                  {convocatoriaActiva.fecha_inicio || convocatoriaActiva.fecha_fin
                    ? ` · ${formatDateRange(convocatoriaActiva.fecha_inicio, convocatoriaActiva.fecha_fin)}`
                    : ""}
                </Typography>
              </Box>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                <Button component={Link} to="/preseleccion" variant="contained" size="large" endIcon={<ArrowForwardIcon />}>
                  Postular ahora
                </Button>
                <Button component={Link} to="/preseleccion/consultar" variant="outlined" size="large">
                  Consultar solicitud
                </Button>
              </Stack>
            </Box>
          </Container>
        </Box>
      )}

      {/* Últimas noticias (Variante 1) */}
      <Section
        id="noticias-destacadas"
        eyebrow="Actualidad"
        title="Últimas noticias"
        action={
          <Button component={Link} to="/noticias" endIcon={<ArrowForwardIcon />}>
            Ver todas
          </Button>
        }
      >
        {newsLoading ? (
          <Grid container spacing={2.5}>
            {[0, 1, 2].map((idx) => (
              <Grid key={idx} size={{ xs: 12, sm: 6, md: 4 }}>
                <Skeleton variant="rounded" height={220} />
              </Grid>
            ))}
          </Grid>
        ) : newsError || featuredNews.length === 0 ? (
          <Typography color="textSecondary" sx={{ py: 2 }}>
            {newsError
              ? "No pudimos cargar las noticias en este momento."
              : "Aún no hay noticias publicadas."}
          </Typography>
        ) : (
          <Grid container spacing={2.5}>
            {featuredNews.map((item) => (
              <Grid key={item.slug} size={{ xs: 12, sm: 6, md: 4 }}>
                <NewsCard item={item} />
              </Grid>
            ))}
          </Grid>
        )}

        {/* Franja CTA editorial de Gedure (Variante 1) */}
        <Box
          component="section"
          aria-labelledby="cta-titulo"
          sx={{
            mt: 6,
            p: { xs: 3, md: 4.5 },
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
            borderLeft: 4,
            borderLeftColor: "primary.main",
            borderRadius: 1,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
            gap: 3,
            alignItems: "center",
          }}
        >
          <Box>
            <MarbeteTag color="primary" holeColor="background.paper">
              Plataforma Gedure
            </MarbeteTag>
            <Typography id="cta-titulo" variant="h5" component="h2" sx={{ mt: 1.25, mb: 0.75, fontSize: { xs: 21, md: 24 } }}>
              ¿Eres estudiante, representante o docente?
            </Typography>
            <Typography color="textSecondary" sx={{ fontSize: 15 }}>
              Consulta boletas, verificación de pagos, avisos institucionales y gestión escolar desde tu cuenta en Gedure.
            </Typography>
            {session.status === "member" && session.name && (
              <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 1, fontWeight: 500 }}>
                Sesión activa como <strong>{session.name}</strong>.
              </Typography>
            )}
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
            <Button
              component={Link}
              to={gedureTo}
              variant="contained"
              size="large"
              startIcon={<GedureLogo iconOnly variant="en-boton" height={17} decorative />}
              endIcon={<ArrowForwardIcon />}
              sx={{ whiteSpace: "nowrap" }}
            >
              {gedureLabel}
            </Button>
            <Button component={Link} to="/contactanos" variant="outlined" size="large">
              Escríbenos
            </Button>
          </Stack>
        </Box>
      </Section>
    </>
  );
}
