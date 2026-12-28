import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import AuthImage from "../../components/ui/AuthImage";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import MarkdownView from "../../components/ui/MarkdownView";
import PaginationBar from "../../components/ui/PaginationBar";
import ResponsivePanel from "../../components/ui/ResponsivePanel";
import SectionLabel from "../../components/ui/SectionLabel";
import { formatDateLong, formatDateTime } from "../../components/utils/dates";
import useTitleHook from "../../hooks/utils/useTitleHook";
import {
  useGetCarteleraComunicadoQuery,
  useGetCarteleraComunicadosQuery,
  useGetCarteleraNoticiaQuery,
  useGetCarteleraNoticiasQuery,
} from "../../modules/comunicacion/api/comunicacionApi";
import { PRIORIDAD_COMUNICADO_META } from "../../modules/comunicacion/comunicacionLabels";
import { NEWS_CATEGORIES, categoryColor, categoryLabel } from "../news/newsCategories";
import NewsGallery from "../news/NewsGallery";

const COM_TITLE_ID = "cartelera-comunicado-titulo";
const NOT_TITLE_ID = "cartelera-noticia-titulo";

function PanelShell({ header, children, onClose }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box
        sx={{
          px: 3,
          pt: 2.5,
          pb: 2,
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0 }}>{header}</Box>
          <IconButton size="small" aria-label="Cerrar panel" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
        {children}
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          px: 3,
          py: 1.75,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          justifyContent: "flex-end",
          flexShrink: 0,
        }}
      >
        <Button type="button" color="inherit" onClick={onClose}>
          Cerrar
        </Button>
      </Stack>
    </Box>
  );
}

function ComunicadoDetalle({ id, onClose }) {
  const { data, isLoading, isError, refetch } = useGetCarteleraComunicadoQuery(id, { skip: !id });
  const item = data?.data;

  if (isLoading) {
    return (
      <PanelShell
        onClose={onClose}
        header={<Typography id={COM_TITLE_ID} variant="h6" sx={{ fontSize: 19 }}>Cargando comunicado…</Typography>}
      >
        <Stack spacing={1.5}>
          <Skeleton width="40%" height={24} />
          <Skeleton width="90%" height={36} />
          <Skeleton height={160} />
        </Stack>
      </PanelShell>
    );
  }
  if (isError || !item) {
    return (
      <PanelShell
        onClose={onClose}
        header={<Typography id={COM_TITLE_ID} variant="h6" sx={{ fontSize: 19 }}>Comunicado</Typography>}
      >
        <LoadError message="No pudimos cargar el comunicado." onRetry={refetch} />
      </PanelShell>
    );
  }

  const pMeta = PRIORIDAD_COMUNICADO_META[item.prioridad] ?? { label: item.prioridad, color: "default" };
  return (
    <PanelShell
      onClose={onClose}
      header={
        <>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.75 }}>
            <Chip size="small" label={pMeta.label} color={pMeta.color} />
            <Typography variant="caption" color="textSecondary">
              {formatDateTime(item.publicado_at ?? item.created_at)}
            </Typography>
          </Stack>
          <Typography id={COM_TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25, overflowWrap: "anywhere" }}>
            {item.titulo}
          </Typography>
        </>
      }
    >
      <MarkdownView content={item.cuerpo} />
    </PanelShell>
  );
}

function NoticiaDetalle({ slug, onClose }) {
  const { data, isLoading, isError, refetch } = useGetCarteleraNoticiaQuery(slug, { skip: !slug });
  const item = data?.data;

  if (isLoading) {
    return (
      <PanelShell
        onClose={onClose}
        header={<Typography id={NOT_TITLE_ID} variant="h6" sx={{ fontSize: 19 }}>Cargando noticia…</Typography>}
      >
        <Stack spacing={1.5}>
          <Skeleton width="40%" height={24} />
          <Skeleton width="90%" height={36} />
          <Skeleton height={220} />
        </Stack>
      </PanelShell>
    );
  }
  if (isError || !item) {
    return (
      <PanelShell
        onClose={onClose}
        header={<Typography id={NOT_TITLE_ID} variant="h6" sx={{ fontSize: 19 }}>Noticia</Typography>}
      >
        <LoadError message="No pudimos cargar la noticia." onRetry={refetch} />
      </PanelShell>
    );
  }

  return (
    <PanelShell
      onClose={onClose}
      header={
        <>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.75 }}>
            <Chip size="small" label={categoryLabel(item.categoria)} color={categoryColor(item.categoria)} />
            {item.visibilidad === "privada" && <Chip size="small" label="Solo comunidad" variant="outlined" color="secondary" />}
            <Typography variant="caption" color="textSecondary">
              {formatDateLong(item.publicada_at ?? item.created_at)}
            </Typography>
          </Stack>
          <Typography id={NOT_TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25, overflowWrap: "anywhere" }}>
            {item.titulo}
          </Typography>
          {item.extracto && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, overflowWrap: "anywhere" }}>
              {item.extracto}
            </Typography>
          )}
        </>
      }
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {item.tiene_portada && item.portada_url && (
          <Box sx={{ borderRadius: 1, overflow: "hidden", border: 1, borderColor: "divider" }}>
            <AuthImage src={item.portada_url} alt={item.titulo} fallbackHeight={220} sx={{ width: "100%", height: 220, objectFit: "cover", display: "block" }} />
          </Box>
        )}
        <Divider />
        <MarkdownView content={item.contenido} />
        <NewsGallery imagenes={item.imagenes} titulo={item.titulo} />
      </Box>
    </PanelShell>
  );
}

export default function CarteleraPage() {
  useTitleHook("Cartelera");
  const [searchParams, setSearchParams] = useSearchParams();
  const comunicadoQueryId = Number(searchParams.get("comunicado") ?? 0);
  const noticiaQuerySlug = searchParams.get("noticia") ?? "";
  const initialTab = searchParams.get("tab") === "noticias" || noticiaQuerySlug ? "noticias" : "comunicados";

  const [tab, setTab] = useState(initialTab);
  const [searchCom, setSearchCom] = useState("");
  const [soloNoLeidos, setSoloNoLeidos] = useState(false);
  const [pageCom, setPageCom] = useState(1);

  const [searchNot, setSearchNot] = useState("");
  const [categoriaNot, setCategoriaNot] = useState("");
  const [pageNot, setPageNot] = useState(1);

  const [selectedComId, setSelectedComId] = useState(null);
  const [selectedNotSlug, setSelectedNotSlug] = useState(null);

  const activeComId = selectedComId ?? (comunicadoQueryId > 0 ? comunicadoQueryId : null);
  const activeNotSlug = selectedNotSlug ?? (noticiaQuerySlug || null);

  const comQuery = useGetCarteleraComunicadosQuery(
    { page: pageCom, per_page: 12, search: searchCom.trim(), ...(soloNoLeidos ? { solo_no_leidos: 1 } : {}) },
    { skip: tab !== "comunicados" },
  );
  const notQuery = useGetCarteleraNoticiasQuery(
    { page: pageNot, per_page: 12, search: searchNot.trim(), categoria: categoriaNot },
    { skip: tab !== "noticias" },
  );

  const closeCom = () => {
    setSelectedComId(null);
    if (searchParams.has("comunicado")) {
      const next = new URLSearchParams(searchParams);
      next.delete("comunicado");
      setSearchParams(next, { replace: true });
    }
  };

  const closeNot = () => {
    setSelectedNotSlug(null);
    if (searchParams.has("noticia")) {
      const next = new URLSearchParams(searchParams);
      next.delete("noticia");
      setSearchParams(next, { replace: true });
    }
  };

  const handleTab = (_e, nextTab) => {
    setTab(nextTab);
    const next = new URLSearchParams(searchParams);
    next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const comunicados = comQuery.data?.data ?? [];
  const noticias = notQuery.data?.data ?? [];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Comunidad · Cartelera</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Cartelera
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Comunicados oficiales dirigidos a tu cuenta y noticias de la comunidad escolar.
        </Typography>
      </Box>

      <Divider sx={{ my: 0.5, borderColor: "text.primary" }} />

      <Tabs value={tab} onChange={handleTab} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tab value="comunicados" label="Comunicados" />
        <Tab value="noticias" label="Noticias" />
      </Tabs>

      {tab === "comunicados" ? (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
            <TextField
              size="small"
              label="Buscar comunicado"
              value={searchCom}
              onChange={(e) => {
                setSearchCom(e.target.value);
                setPageCom(1);
              }}
              sx={{ flex: 1 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={soloNoLeidos}
                  onChange={(e) => {
                    setSoloNoLeidos(e.target.checked);
                    setPageCom(1);
                  }}
                />
              }
              label="Solo no leídos"
            />
          </Stack>

          {comQuery.isLoading ? (
            <Stack spacing={1.25}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={74} variant="rounded" />
              ))}
            </Stack>
          ) : comQuery.isError ? (
            <LoadError message="No pudimos cargar tus comunicados." onRetry={comQuery.refetch} />
          ) : comunicados.length === 0 ? (
            <EmptyState title="No tienes comunicados" text="Los avisos oficiales dirigidos a tu cuenta aparecerán aquí." />
          ) : (
            <>
              <Stack spacing={1.25}>
                {comunicados.map((item) => {
                  const pMeta = PRIORIDAD_COMUNICADO_META[item.prioridad] ?? { label: item.prioridad, color: "default" };
                  const unread = !item.leido_at;
                  return (
                    <Box
                      key={item.id}
                      component="button"
                      type="button"
                      onClick={() => setSelectedComId(item.id)}
                      sx={{
                        width: "100%",
                        textAlign: "left",
                        p: 2,
                        color: "text.primary",
                        fontFamily: "inherit",
                        border: 1,
                        borderColor: unread ? "primary.main" : "divider",
                        borderLeft: unread ? 4 : 1,
                        borderLeftColor: unread ? "primary.main" : "divider",
                        borderRadius: 1,
                        bgcolor: "background.surface",
                        cursor: "pointer",
                        transition: "background-color 0.15s ease",
                        "&:hover": { bgcolor: "action.hover" },
                      }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 0.75 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                          {unread && <Chip size="small" label="Nuevo" color="primary" />}
                          <Chip size="small" label={pMeta.label} color={pMeta.color} variant="outlined" />
                        </Stack>
                        <Typography variant="caption" color="textSecondary">
                          {formatDateTime(item.publicado_at ?? item.created_at)}
                        </Typography>
                      </Stack>
                      <Typography variant="subtitle1" color="textPrimary" sx={{ fontWeight: unread ? 700 : 600, overflowWrap: "anywhere" }}>
                        {item.titulo}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
              {comQuery.data?.meta && (
                <PaginationBar
                  meta={comQuery.data.meta}
                  page={pageCom}
                  perPage={12}
                  perPageOptions={[12]}
                  noun="comunicados"
                  selectId="cartelera-com-per-page"
                  onPageChange={setPageCom}
                  onPerPageChange={() => {}}
                />
              )}
            </>
          )}
        </Box>
      ) : (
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
                      onClick={() => setSelectedNotSlug(item.slug)}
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
      )}

      <ResponsivePanel open={Boolean(activeComId)} onClose={closeCom} labelledBy={COM_TITLE_ID} width={600}>
        {activeComId ? <ComunicadoDetalle key={activeComId} id={activeComId} onClose={closeCom} /> : null}
      </ResponsivePanel>

      <ResponsivePanel open={Boolean(activeNotSlug)} onClose={closeNot} labelledBy={NOT_TITLE_ID} width={680}>
        {activeNotSlug ? <NoticiaDetalle key={activeNotSlug} slug={activeNotSlug} onClose={closeNot} /> : null}
      </ResponsivePanel>
    </Box>
  );
}
