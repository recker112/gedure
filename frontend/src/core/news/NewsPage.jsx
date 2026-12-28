/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * MUI
 */
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Components
 */
import LoadError from "../../components/ui/LoadError";
import PageHeader from "../../components/ui/PageHeader";
import PaginationBar from "../../components/ui/PaginationBar";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { useGetPublicNoticiasQuery } from "../../store/services/publico/publicoApi";
import NewsCard from "./NewsCard";
import { NEWS_CATEGORIES } from "./newsCategories";

export default function NewsPage() {
  useTitleHook("Noticias");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;
    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const { data, isLoading, isFetching, isError, refetch } = useGetPublicNoticiasQuery({
    page,
    per_page: perPage,
    ...(search ? { search } : {}),
    ...(categoria ? { categoria } : {}),
  });

  const items = data?.data ?? [];
  const meta = data?.meta;

  const handleCategory = (next) => {
    setCategoria(next);
    setPage(1);
  };

  const handlePerPage = (next) => {
    setPerPage(next);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        eyebrow="Actualidad"
        title="Noticias"
        description="Avisos, actividades y celebraciones de nuestra comunidad educativa."
      >
        <TextField
          type="search"
          label="Buscar noticia"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          size="small"
          sx={{ mt: 3, width: { xs: "100%", sm: 360 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <Stack
          direction="row"
          spacing={1}
          role="group"
          aria-label="Filtrar por categoría"
          sx={{ mt: 2, flexWrap: "wrap", gap: 1, "& > *": { ml: "0 !important" } }}
        >
          <Chip
            label="Todas"
            clickable
            size="small"
            color={categoria === "" ? "primary" : "default"}
            variant={categoria === "" ? "filled" : "outlined"}
            onClick={() => handleCategory("")}
          />
          {NEWS_CATEGORIES.map((cat) => (
            <Chip
              key={cat.value}
              label={cat.label}
              clickable
              size="small"
              color={categoria === cat.value ? cat.color : "default"}
              variant={categoria === cat.value ? "filled" : "outlined"}
              onClick={() => handleCategory(cat.value)}
            />
          ))}
        </Stack>
      </PageHeader>

      <Container maxWidth="lg" component="section" aria-label="Listado de noticias" sx={{ py: { xs: 5, md: 7 } }}>
        {isLoading ? (
          <Grid container spacing={2.5}>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <Grid key={idx} size={{ xs: 12, sm: 6, md: 4 }}>
                <Skeleton variant="rounded" height={240} />
              </Grid>
            ))}
          </Grid>
        ) : isError ? (
          <LoadError message="No pudimos cargar las noticias." onRetry={refetch} />
        ) : items.length > 0 ? (
          <>
            <Grid container spacing={2.5} sx={{ opacity: isFetching ? 0.7 : 1, transition: "opacity 0.15s ease" }}>
              {items.map((item) => (
                <Grid key={item.slug} size={{ xs: 12, sm: 6, md: 4 }}>
                  <NewsCard item={item} headingLevel="h2" />
                </Grid>
              ))}
            </Grid>
            {meta && (
              <PaginationBar
                meta={meta}
                page={page}
                perPage={perPage}
                perPageOptions={[9, 12, 24]}
                noun="noticias"
                selectId="public-noticias-per-page"
                onPageChange={setPage}
                onPerPageChange={handlePerPage}
              />
            )}
          </>
        ) : (
          <Typography role="status" color="textSecondary" sx={{ textAlign: "center", py: 6 }}>
            {search
              ? `No se ha encontrado nada relacionado con «${search}». Prueba con otras palabras.`
              : "Aún no hay noticias publicadas en esta categoría."}
          </Typography>
        )}
      </Container>
    </>
  );
}
