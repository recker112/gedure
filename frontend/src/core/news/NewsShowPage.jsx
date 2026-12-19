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
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

/**
 * Components
 */
import Fallback from "../../components/routers/Fallback";
import MarbeteTag from "../../components/ui/MarbeteTag";
import { formatDateLong } from "../../components/utils/dates";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { NewsCover } from "./NewsCard";
import { categoryColor, findNews } from "./newsData";

export default function NewsShowPage() {
  const { slug } = useParams();
  const item = findNews(slug);
  useTitleHook(item ? item.title : "Noticia no encontrada");

  if (!item) {
    return <Fallback component="section" text="Noticia no encontrada." homeButton />;
  }

  return (
    <Container maxWidth="md" component="article" sx={{ py: { xs: 4, md: 7 } }}>
      <Breadcrumbs aria-label="Ruta de navegación" sx={{ mb: 3, fontSize: 13.5 }}>
        <MuiLink component={Link} to="/" color="inherit">
          Inicio
        </MuiLink>
        <MuiLink component={Link} to="/noticias" color="inherit">
          Noticias
        </MuiLink>
        <Typography color="textPrimary" aria-current="page" noWrap sx={{ maxWidth: 240, fontSize: 13.5 }}>
          {item.title}
        </Typography>
      </Breadcrumbs>

      <Box sx={{ pb: 3, mb: 4, borderBottom: 1, borderColor: "text.primary" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2, flexWrap: "wrap" }}>
          <MarbeteTag color={categoryColor(item.category)} holeColor="background.default">
            {item.category}
          </MarbeteTag>
          <Typography variant="body2" color="textSecondary" component="time" dateTime={item.date}>
            {formatDateLong(item.date)}
          </Typography>
        </Stack>

        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 28, md: 38 }, lineHeight: 1.15, mb: 1.75 }}>
          {item.title}
        </Typography>
        <Typography color="textSecondary" sx={{ fontSize: { xs: 16.5, md: 18.5 }, lineHeight: 1.65 }}>
          {item.excerpt}
        </Typography>
      </Box>

      <Box sx={{ mb: 4 }}>
        <NewsCover height={{ xs: 180, md: 280 }} />
      </Box>

      <Stack spacing={2.25} sx={{ fontSize: 17 }}>
        {item.body.map((paragraph) => (
          <Typography key={paragraph.slice(0, 24)} sx={{ fontSize: "inherit", lineHeight: 1.8 }}>
            {paragraph}
          </Typography>
        ))}
      </Stack>

      <Box sx={{ mt: 5, pt: 3, borderTop: 1, borderColor: "divider" }}>
        <Button component={Link} to="/noticias" variant="outlined" startIcon={<ArrowBackIcon />}>
          Volver a noticias
        </Button>
      </Box>
    </Container>
  );
}
