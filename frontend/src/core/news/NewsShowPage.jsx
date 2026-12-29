/**
 * React
 */
import { Link, useParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

/**
 * Components
 */
import Fallback from "../../components/routers/Fallback";
import LoadError from "../../components/ui/LoadError";
import MarbeteTag from "../../components/ui/MarbeteTag";
import MarkdownView from "../../components/ui/MarkdownView";
import { formatDateLong } from "../../components/utils/dates";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { useGetPublicNoticiaQuery } from "../../store/services/publico/publicoApi";
import { NewsCover } from "./NewsCard";
import { categoryColor, categoryLabel } from "./newsCategories";
import NewsGallery from "./NewsGallery";

export default function NewsShowPage() {
  const { slug } = useParams();
  const { data, isLoading, error, refetch } = useGetPublicNoticiaQuery(slug, { skip: !slug });
  const item = data?.data ?? null;

  useTitleHook(item ? item.titulo : isLoading ? "Cargando noticia..." : "Noticia no encontrada");

  if (isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
        <Skeleton width={220} height={24} sx={{ mb: 3 }} />
        <Skeleton variant="text" height={54} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="80%" height={28} sx={{ mb: 4 }} />
        <Skeleton variant="rounded" height={280} sx={{ mb: 4 }} />
        <Skeleton variant="text" height={24} />
        <Skeleton variant="text" height={24} />
        <Skeleton variant="text" width="60%" height={24} />
      </Container>
    );
  }

  if (error && error.status !== 404) {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
        <LoadError message="No pudimos cargar esta noticia." onRetry={refetch} />
      </Container>
    );
  }

  if (!item) {
    return <Fallback component="section" text="Noticia no encontrada." homeButton />;
  }

  const publishedAt = item.publicada_at ?? item.created_at;

  return (
    <Container maxWidth="md" component="article" sx={{ py: { xs: 4, md: 7 }, minWidth: 0 }}>
      <Breadcrumbs aria-label="Ruta de navegación" sx={{ mb: 3, fontSize: 13.5 }}>
        <MuiLink component={Link} to="/" color="inherit">
          Inicio
        </MuiLink>
        <MuiLink component={Link} to="/noticias" color="inherit">
          Noticias
        </MuiLink>
        <Typography color="textPrimary" aria-current="page" noWrap sx={{ maxWidth: 240, fontSize: 13.5 }}>
          {item.titulo}
        </Typography>
      </Breadcrumbs>

      <Box sx={{ pb: 3, mb: 4, borderBottom: 1, borderColor: "text.primary" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2, flexWrap: "wrap" }}>
          <MarbeteTag color={categoryColor(item.categoria)} holeColor="background.default">
            {categoryLabel(item.categoria)}
          </MarbeteTag>
          {publishedAt && (
            <Typography variant="body2" color="textSecondary" component="time" dateTime={publishedAt}>
              {formatDateLong(publishedAt)}
            </Typography>
          )}
        </Stack>

        <Typography
          variant="h3"
          component="h1"
          sx={{ fontSize: { xs: 28, md: 38 }, lineHeight: 1.15, mb: 1.75, overflowWrap: "anywhere" }}
        >
          {item.titulo}
        </Typography>
        <Typography color="textSecondary" sx={{ fontSize: { xs: 16.5, md: 18.5 }, lineHeight: 1.65, overflowWrap: "anywhere" }}>
          {item.extracto}
        </Typography>
      </Box>

      {item.tiene_portada && item.portada_url && (
        <Box sx={{ mb: 4 }}>
          <NewsCover src={item.portada_url} alt={item.titulo} height={{ xs: 200, md: 340 }} priority />
        </Box>
      )}

      <MarkdownView content={item.contenido} sx={{ fontSize: 17 }} />

      <NewsGallery imagenes={item.imagenes} titulo={item.titulo} />

      <Box sx={{ mt: 5, pt: 3, borderTop: 1, borderColor: "divider" }}>
        <Button component={Link} to="/noticias" variant="outlined" startIcon={<ArrowBackIcon />}>
          Volver a noticias
        </Button>
      </Box>
    </Container>
  );
}
