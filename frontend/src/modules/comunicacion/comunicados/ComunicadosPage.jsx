import { useState } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";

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
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { notify } from "../../../components/notify/notify";
import { formatDateTime } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import {
  useArchivarComunicadoMutation,
  useDeleteComunicadoMutation,
  useGetComunicadoQuery,
  useGetComunicadosQuery,
  usePublicarComunicadoMutation,
} from "../api/comunicacionApi";
import {
  AUDIENCIA_LABELS,
  ESTADO_COMUNICADO_META,
  PRIORIDAD_COMUNICADO_META,
} from "../comunicacionLabels";
import ComunicadoLecturasPanel from "./ComunicadoLecturasPanel";
import ComunicadoPanel from "./ComunicadoPanel";

export default function ComunicadosPage() {
  useTitleHook("Comunicados");
  const dispatch = useDispatch();
  const can = useCanAccess();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryId = Number(searchParams.get("comunicado") ?? 0);

  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [editorState, setEditorState] = useState({ open: false, item: null, seq: 0 });
  const [lecturasItem, setLecturasItem] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, action: null, item: null });

  const canCreate = can({ permission: "comunicacion.comunicado.create" });
  const canUpdate = can({ permission: "comunicacion.comunicado.update" });
  const canDestroy = can({ permission: "comunicacion.comunicado.destroy" });

  const { data, isLoading, isError, refetch } = useGetComunicadosQuery({
    page,
    per_page: perPage,
    search: search.trim(),
    estado,
    prioridad,
  });

  const { data: linkedData } = useGetComunicadoQuery(queryId, {
    skip: !Number.isInteger(queryId) || queryId <= 0 || Boolean(lecturasItem),
  });

  const [publicarComunicado, { isLoading: publishing }] = usePublicarComunicadoMutation();
  const [archivarComunicado, { isLoading: archiving }] = useArchivarComunicadoMutation();
  const [deleteComunicado, { isLoading: deleting }] = useDeleteComunicadoMutation();

  const items = data?.data ?? [];
  const meta = data?.meta;
  const activeLecturas = lecturasItem ?? (queryId > 0 ? linkedData?.data ?? null : null);

  const openCreate = () => {
    setEditorState((prev) => ({ open: true, item: null, seq: prev.seq + 1 }));
  };

  const openEdit = (item) => {
    setEditorState((prev) => ({ open: true, item, seq: prev.seq + 1 }));
  };

  const closeLecturas = () => {
    setLecturasItem(null);
    if (searchParams.has("comunicado")) {
      const next = new URLSearchParams(searchParams);
      next.delete("comunicado");
      setSearchParams(next, { replace: true });
    }
  };

  const handleConfirm = async () => {
    const { action, item } = confirmState;
    if (!item || !action) return;

    try {
      if (action === "publicar") {
        await publicarComunicado(item.id).unwrap();
        notify.success("El comunicado se está enviando a los destinatarios.");
      } else if (action === "archivar") {
        await archivarComunicado(item.id).unwrap();
        notify.success("Comunicado archivado.");
      } else if (action === "eliminar") {
        await deleteComunicado(item.id).unwrap();
        notify.success("Comunicado eliminado.");
      }
      setConfirmState({ open: false, action: null, item: null });
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const confirmBusy = publishing || archiving || deleting;
  const confirmCopy =
    confirmState.action === "publicar"
      ? { title: "Publicar comunicado", text: `Se enviará «${confirmState.item?.titulo}» a toda su audiencia.`, label: "Publicar y enviar", color: "primary" }
      : confirmState.action === "archivar"
        ? { title: "Archivar comunicado", text: `«${confirmState.item?.titulo}» dejará de mostrarse en la cartelera.`, label: "Archivar", color: "warning" }
        : { title: "Eliminar comunicado", text: `¿Seguro que deseas eliminar «${confirmState.item?.titulo}»?`, label: "Eliminar", color: "error" };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 } }}>
            Comunicados
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Envía avisos institucionales con audiencia dirigida y seguimiento de lectura.
          </Typography>
        </Box>
        {canCreate && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate} sx={{ alignSelf: { xs: "stretch", sm: "auto" } }}>
            Nuevo comunicado
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
        <TextField
          size="small"
          label="Buscar por título"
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
          label="Estado"
          value={estado}
          onChange={(e) => {
            setEstado(e.target.value);
            setPage(1);
          }}
          sx={{ minWidth: { md: 160 } }}
        >
          <MenuItem value="">Todos</MenuItem>
          {Object.entries(ESTADO_COMUNICADO_META).map(([value, m]) => (
            <MenuItem key={value} value={value}>{m.label}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Prioridad"
          value={prioridad}
          onChange={(e) => {
            setPrioridad(e.target.value);
            setPage(1);
          }}
          sx={{ minWidth: { md: 160 } }}
        >
          <MenuItem value="">Todas</MenuItem>
          {Object.entries(PRIORIDAD_COMUNICADO_META).map(([value, m]) => (
            <MenuItem key={value} value={value}>{m.label}</MenuItem>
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
        <LoadError message="No pudimos cargar los comunicados." onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState title="No hay comunicados" text="Crea el primer borrador para notificar a la comunidad escolar." />
      ) : (
        <>
          <TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Título</TableCell>
                  <TableCell>Audiencia</TableCell>
                  <TableCell>Prioridad</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Lecturas</TableCell>
                  <TableCell align="right">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const pMeta = PRIORIDAD_COMUNICADO_META[item.prioridad] ?? { label: item.prioridad, color: "default" };
                  const eMeta = ESTADO_COMUNICADO_META[item.estado] ?? { label: item.estado, color: "default" };
                  return (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ minWidth: 200 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                          {item.titulo}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {item.publicado_at ? formatDateTime(item.publicado_at) : formatDateTime(item.created_at)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="textSecondary">
                          {AUDIENCIA_LABELS[item.audiencia_tipo] ?? item.audiencia_tipo}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={pMeta.label} color={pMeta.color} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={eMeta.label} color={eMeta.color} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {item.leidos_count} / {item.total_destinatarios}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {item.estado === "borrador" && canUpdate && (
                          <>
                            <Tooltip title="Editar borrador">
                              <IconButton size="small" aria-label={`Editar ${item.titulo}`} onClick={() => openEdit(item)}>
                                <EditOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Publicar y enviar">
                              <IconButton
                                size="small"
                                color="primary"
                                aria-label={`Publicar ${item.titulo}`}
                                onClick={() => setConfirmState({ open: true, action: "publicar", item })}
                              >
                                <SendOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        {item.estado !== "borrador" && (
                          <Tooltip title="Ver lecturas">
                            <IconButton size="small" aria-label={`Lecturas de ${item.titulo}`} onClick={() => setLecturasItem(item)}>
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {item.estado === "publicado" && canUpdate && (
                          <Tooltip title="Archivar">
                            <IconButton
                              size="small"
                              aria-label={`Archivar ${item.titulo}`}
                              onClick={() => setConfirmState({ open: true, action: "archivar", item })}
                            >
                              <ArchiveOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {["borrador", "archivado"].includes(item.estado) && canDestroy && (
                          <Tooltip title="Eliminar">
                            <IconButton
                              size="small"
                              color="error"
                              aria-label={`Eliminar ${item.titulo}`}
                              onClick={() => setConfirmState({ open: true, action: "eliminar", item })}
                            >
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
              noun="comunicados"
              selectId="comunicados-per-page"
              onPageChange={setPage}
              onPerPageChange={(n) => {
                setPerPage(n);
                setPage(1);
              }}
            />
          )}
        </>
      )}

      <ComunicadoPanel
        open={editorState.open}
        comunicado={editorState.item}
        formKey={`com-${editorState.item?.id ?? "new"}-${editorState.seq}`}
        onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
      />

      <ComunicadoLecturasPanel
        open={Boolean(activeLecturas)}
        comunicado={activeLecturas}
        onClose={closeLecturas}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmCopy.title}
        text={confirmCopy.text}
        confirmLabel={confirmCopy.label}
        confirmColor={confirmCopy.color}
        loading={confirmBusy}
        onConfirm={handleConfirm}
        onClose={() => setConfirmState({ open: false, action: null, item: null })}
      />
    </Box>
  );
}
