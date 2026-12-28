import { useState } from "react";
import { useDispatch } from "react-redux";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";

import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { notify } from "../../../components/notify/notify";
import { NEWS_CATEGORIES } from "../../../core/news/newsCategories";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import {
  useArchivarNoticiaMutation,
  useDeleteNoticiaMutation,
  useGetAdminNoticiasQuery,
  usePublicarNoticiaMutation,
} from "../api/comunicacionApi";
import { ESTADO_NOTICIA_META, VISIBILIDAD_NOTICIA_META } from "../comunicacionLabels";
import NoticiaPanel from "./NoticiaPanel";
import NoticiasTable from "./NoticiasTable";

export default function NoticiasPage() {
  useTitleHook("Noticias");
  const dispatch = useDispatch();
  const can = useCanAccess();

  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("");
  const [visibilidad, setVisibilidad] = useState("");
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [editor, setEditor] = useState({ open: false, item: null, seq: 0 });
  const [confirm, setConfirm] = useState({ open: false, action: null, item: null });

  const canCreate = can({ permission: "comunicacion.noticia.create" });
  const canUpdate = can({ permission: "comunicacion.noticia.update" });
  const canDestroy = can({ permission: "comunicacion.noticia.destroy" });

  const { data, isLoading, isError, refetch } = useGetAdminNoticiasQuery({
    page,
    per_page: perPage,
    search: search.trim(),
    categoria,
    visibilidad,
    estado,
  });

  const [publicarNoticia, { isLoading: publishing }] = usePublicarNoticiaMutation();
  const [archivarNoticia, { isLoading: archiving }] = useArchivarNoticiaMutation();
  const [deleteNoticia, { isLoading: deleting }] = useDeleteNoticiaMutation();

  const items = data?.data ?? [];
  const meta = data?.meta;

  const handleConfirm = async () => {
    const { action, item } = confirm;
    if (!action || !item) return;

    try {
      if (action === "publicar") {
        await publicarNoticia(item.id).unwrap();
        notify.success("Noticia publicada.");
      } else if (action === "archivar") {
        await archivarNoticia(item.id).unwrap();
        notify.success("Noticia archivada.");
      } else if (action === "eliminar") {
        await deleteNoticia(item.id).unwrap();
        notify.success("Noticia eliminada.");
      }
      setConfirm({ open: false, action: null, item: null });
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const confirmBusy = publishing || archiving || deleting;
  const confirmCopy =
    confirm.action === "publicar"
      ? { title: "Publicar noticia", text: `«${confirm.item?.titulo}» será visible según su configuración.`, label: "Publicar", color: "primary" }
      : confirm.action === "archivar"
        ? { title: "Archivar noticia", text: `«${confirm.item?.titulo}» dejará de mostrarse en la web y cartelera.`, label: "Archivar", color: "warning" }
        : { title: "Eliminar noticia", text: `¿Seguro que deseas eliminar «${confirm.item?.titulo}»?`, label: "Eliminar", color: "error" };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Comunicación</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Noticias
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Gestiona noticias públicas para la web y publicaciones internas para la cartelera.
          </Typography>
        </Box>
        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setEditor((p) => ({ open: true, item: null, seq: p.seq + 1 }))}
            sx={{ alignSelf: { xs: "stretch", sm: "flex-end" }, flexShrink: 0 }}
          >
            Nueva noticia
          </Button>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          <TextField
            size="small"
            label="Buscar noticia"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            sx={{ flex: 1 }}
          />
          <TextField
            select
            size="small"
            label="Categoría"
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 150 } }}
          >
            <MenuItem value="">Todas</MenuItem>
            {NEWS_CATEGORIES.map((c) => (
              <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Visibilidad"
            value={visibilidad}
            onChange={(e) => {
              setVisibilidad(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 140 } }}
          >
            <MenuItem value="">Todas</MenuItem>
            {Object.entries(VISIBILIDAD_NOTICIA_META).map(([v, m]) => (
              <MenuItem key={v} value={v}>{m.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Estado"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 140 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_NOTICIA_META).map(([v, m]) => (
              <MenuItem key={v} value={v}>{m.label}</MenuItem>
            ))}
          </TextField>
        </Stack>

        {isLoading ? (
          <Stack spacing={1.25}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={54} variant="rounded" />
            ))}
          </Stack>
        ) : isError ? (
          <LoadError message="No pudimos cargar las noticias." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState title="No hay noticias" text="Crea la primera noticia en borrador para empezar." />
        ) : (
          <>
            <NoticiasTable
              items={items}
              canUpdate={canUpdate}
              canDestroy={canDestroy}
              onEdit={(item) => setEditor((p) => ({ open: true, item, seq: p.seq + 1 }))}
              onConfirmAction={(action, item) => setConfirm({ open: true, action, item })}
            />

            {meta && (
              <PaginationBar
                meta={meta}
                page={page}
                perPage={perPage}
                perPageOptions={[15, 30, 50]}
                noun="noticias"
                selectId="admin-noticias-per-page"
                onPageChange={setPage}
                onPerPageChange={(n) => {
                  setPerPage(n);
                  setPage(1);
                }}
              />
            )}
          </>
        )}
      </Stack>

      <NoticiaPanel
        open={editor.open}
        noticia={editor.item}
        formKey={`not-${editor.item?.id ?? "new"}-${editor.seq}`}
        onClose={() => setEditor((p) => ({ ...p, open: false }))}
        onCreated={(created) => {
          if (created) {
            setEditor((p) => ({ open: true, item: created, seq: p.seq + 1 }));
          } else {
            setEditor((p) => ({ ...p, open: false }));
          }
        }}
      />

      <ConfirmDialog
        open={confirm.open}
        title={confirmCopy.title}
        text={confirmCopy.text}
        confirmLabel={confirmCopy.label}
        color={confirmCopy.color}
        loading={confirmBusy}
        onConfirm={handleConfirm}
        onClose={() => setConfirm({ open: false, action: null, item: null })}
      />
    </Box>
  );
}
