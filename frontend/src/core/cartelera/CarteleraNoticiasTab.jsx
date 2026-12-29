import { useState } from "react";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import AuthImage from "../../components/ui/AuthImage";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import { useGetCarteleraNoticiasQuery } from "../../modules/comunicacion/api/comunicacionApi";
import { NEWS_CATEGORIES, categoryColor, categoryLabel } from "../news/newsCategories";

/**
 * Pestaña de noticias dentro de Cartelera.
 */
export default function CarteleraNoticiasTab({ onSelect }) {
  const [searchNot, setSearchNot] = useState("");
  const [categoriaNot, setCategoriaNot] = useState("");
  const [pageNot, setPageNot] = useState(1);

  const notQuery = useGetCarteleraNoticiasQuery({
    page: pageNot,
    per_page: 12,
    search: searchNot.trim(),
    categoria: categoriaNot,
  });

  const noticias = notQuery.data?.data ?? [];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        <TextField
          size="small"
          label="Buscar noticia"
          value={searchNot}
          onChange={(e) => {
            setSearchNot(e.target.value);
            setPageNot(1);
          }}
          sx={{ flex: 1 }}
        />
        <TextField
          select
          size="small"
          label="Categoría"
          value={categoriaNot}
          onChange={(e) => {
            setCategoriaNot(e.target.value);
            setPageNot(1);
          }}
          sx={{ minWidth: { xs: "100%", sm: 180 } }}
        >
          <MenuItem value="">Todas</MenuItem>
          {NEWS_CATEGORIES.map((c) => (
            <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
          ))}
        </TextField>
      </Stack>

      {notQuery.isLoading ? (
        <Grid container spacing={2}>
          {[0, 1, 2].map((i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
              <Skeleton variant="rounded" height={220} />
            </Grid>
          ))}
        </Grid>
      ) : notQuery.isError ? (
        <LoadError message="No pudimos cargar las noticias." onRetry={notQuery.refetch} />
      ) : noticias.length === 0 ? (
        <EmptyState title="No hay noticias" text="Las publicaciones internas y públicas aparecerán aquí." />
      ) : (
        <>
          <Grid container spacing={2}>
            {noticias.map((item) => (
              <Grid key={item.slug} size={{ xs: 12, sm: 6, md: 4 }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => onSelect(item.slug)}
                  sx={{
                    width: "100%",
                    height: "100%",
                    p: 0,
                    textAlign: "left",
                    color: "text.primary",
                    fontFamily: "inherit",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    overflow: "hidden",
                    bgcolor: "background.surface",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
                  }}
                >
                  {item.tiene_portada && item.portada_url && (
                    <AuthImage
                      src={item.portada_url}
                      alt={item.titulo}
                      fallbackHeight={150}
                      sx={{ width: "100%", height: 150, objectFit: "cover", display: "block", borderBottom: 1, borderColor: "divider" }}
                    />
                  )}
                  <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", gap: 0.75 }}>
                      <Chip size="small" label={categoryLabel(item.categoria)} color={categoryColor(item.categoria)} />
                      {item.visibilidad === "privada" && <Chip size="small" label="Interna" variant="outlined" color="secondary" />}
                    </Stack>
                    <Typography variant="subtitle1" color="textPrimary" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {item.titulo}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                      {item.extracto}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
          {notQuery.data?.meta && (
            <PaginationBar
              meta={notQuery.data.meta}
              page={pageNot}
              perPage={12}
              perPageOptions={[12]}
              noun="noticias"
              selectId="cartelera-not-per-page"
              onPageChange={setPageNot}
              onPerPageChange={() => {}}
            />
          )}
        </>
      )}
    </Box>
  );
}
