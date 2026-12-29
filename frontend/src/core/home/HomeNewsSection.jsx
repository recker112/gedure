/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

/**
 * Components
 */
import GedureLogo from "../../components/brand/GedureLogo";
import MarbeteTag from "../../components/ui/MarbeteTag";
import Section from "../../components/ui/Section";
import { useSessionNav } from "../../hooks/auth/useSessionNav";
import { useGetPublicNoticiasQuery } from "../../store/services/publico/publicoApi";
import NewsCard from "../news/NewsCard";

/**
 * Sección de últimas noticias y franja CTA de acceso a Gedure en la landing.
 */
export default function HomeNewsSection() {
  const session = useSessionNav();
  const { data: newsResponse, isLoading: newsLoading, isError: newsError } = useGetPublicNoticiasQuery({ per_page: 3 });
  const featuredNews = newsResponse?.data ?? [];
  const gedureTo = session.status === "guest" ? "/auth" : session.to;
  const gedureLabel =
    session.status === "guest"
      ? "Entrar a Gedure"
      : session.status === "member"
        ? "Ir a Gedure"
        : "Continuar verificación";

  return (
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

      {/* Franja CTA editorial de Gedure */}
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
  );
}
