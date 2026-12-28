import { useState } from "react";
import { useDispatch } from "react-redux";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";

import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { notify } from "../../../components/notify/notify";
import { formatDate } from "../../../components/utils/dates";
import { NEWS_CATEGORIES, categoryLabel } from "../../../core/news/newsCategories";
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
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 } }}>
            Noticias
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Gestiona noticias públicas para la web y publicaciones internas para la cartelera.
          </Typography>
        </Box>
        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setEditor((p) => ({ open: true, item: null, seq: p.seq + 1 }))}
            sx={{ alignSelf: { xs: "stretch", sm: "auto" } }}
          >
            Nueva noticia
          </Button>
        )}
      </Stack>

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
          sx={{ minWidth: { md: 150 } }}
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
          sx={{ minWidth: { md: 140 } }}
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
          sx={{ minWidth: { md: 140 } }}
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
          <TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Título</TableCell>
                  <TableCell>Categoría</TableCell>
                  <TableCell>Visibilidad</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const vMeta = VISIBILIDAD_NOTICIA_META[item.visibilidad] ?? { label: item.visibilidad, color: "default" };
                  const eMeta = ESTADO_NOTICIA_META[item.estado] ?? { label: item.estado, color: "default" };
                  return (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ minWidth: 200 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                          {item.titulo}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          /{item.slug}
                        </Typography>
                      </TableCell>
                      <TableCell>{categoryLabel(item.categoria)}</TableCell>
                      <TableCell>
                        <Chip size="small" label={vMeta.label} color={vMeta.color} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={eMeta.label} color={eMeta.color} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="textSecondary">
                          {formatDate(item.publicada_at ?? item.created_at)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {canUpdate && (
                          <Tooltip title="Editar">
                            <IconButton size="small" aria-label={`Editar ${item.titulo}`} onClick={() => setEditor((p) => ({ open: true, item, seq: p.seq + 1 }))}>
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {item.estado !== "publicada" && canUpdate && (
                          <Tooltip title="Publicar">
                            <IconButton size="small" color="primary" aria-label={`Publicar ${item.titulo}`} onClick={() => setConfirm({ open: true, action: "publicar", item })}>
                              <PublishOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {item.estado === "publicada" && canUpdate && (
                          <Tooltip title="Archivar">
                            <IconButton size="small" aria-label={`Archivar ${item.titulo}`} onClick={() => setConfirm({ open: true, action: "archivar", item })}>
                              <ArchiveOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canDestroy && (
                          <Tooltip title="Eliminar">
                            <IconButton size="small" color="error" aria-label={`Eliminar ${item.titulo}`} onClick={() => setConfirm({ open: true, action: "eliminar", item })}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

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
        confirmColor={confirmCopy.color}
        loading={confirmBusy}
        onConfirm={handleConfirm}
        onClose={() => setConfirm({ open: false, action: null, item: null })}
      />
    </Box>
  );
}
