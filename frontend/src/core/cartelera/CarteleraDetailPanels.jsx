import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import AuthImage from "../../components/ui/AuthImage";
import LoadError from "../../components/ui/LoadError";
import MarkdownView from "../../components/ui/MarkdownView";
import { formatDateLong, formatDateTime } from "../../components/utils/dates";
import {
  useGetCarteleraComunicadoQuery,
  useGetCarteleraNoticiaQuery,
} from "../../modules/comunicacion/api/comunicacionApi";
import { PRIORIDAD_COMUNICADO_META } from "../../modules/comunicacion/comunicacionLabels";
import { categoryColor, categoryLabel } from "../news/newsCategories";
import NewsGallery from "../news/NewsGallery";

export const COM_TITLE_ID = "cartelera-comunicado-titulo";
export const NOT_TITLE_ID = "cartelera-noticia-titulo";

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

export function ComunicadoDetalle({ id, onClose }) {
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

export function NoticiaDetalle({ slug, onClose }) {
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
