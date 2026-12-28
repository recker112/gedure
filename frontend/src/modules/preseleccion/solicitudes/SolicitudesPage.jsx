/**
 * React
 */
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import {
  useDeleteSolicitudMutation,
  useExportarSolicitudesMutation,
  useGetConvocatoriasQuery,
  useGetSolicitudesQuery,
} from "../api/preseleccionApi";
import { ESTADO_SOLICITUD_OPTIONS } from "../preseleccionLabels";
import AceptarSolicitudPanel from "./AceptarSolicitudPanel";
import CambiarEstadoDialog from "./CambiarEstadoDialog";
import CitarSolicitudDialog from "./CitarSolicitudDialog";
import RechazarSolicitudDialog from "./RechazarSolicitudDialog";
import SolicitudDetallePanel from "./SolicitudDetallePanel";
import SolicitudesTable from "./SolicitudesTable";

export default function SolicitudesPage() {
  useTitleHook("Solicitudes de preselección");
  const dispatch = useDispatch();
  const can = useCanAccess();
  const [searchParams, setSearchParams] = useSearchParams();

  const canRevisar = can({ permission: "preseleccion.solicitud.revisar" });
  const canAceptar = can({ permission: "preseleccion.solicitud.aceptar" });
  const canConvocatorias = can({
    permission: ["preseleccion.convocatoria.show", "preseleccion.solicitud.show"],
  });

  const querySolicitudId = Number(searchParams.get("solicitud") ?? 0);

  const [search, setSearch] = useState("");
  const [convocatoriaId, setConvocatoriaId] = useState("");
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [selectedId, setSelectedId] = useState(null);
  const [acceptState, setAcceptState] = useState({ open: false, item: null, seq: 0 });
  const [citarState, setCitarState] = useState({ open: false, item: null, seq: 0 });
  const [rechazarState, setRechazarState] = useState({ open: false, item: null, seq: 0 });
  const [estadoState, setEstadoState] = useState({ open: false, item: null, seq: 0 });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeFilters = {
    search: search.trim(),
    convocatoria_id: convocatoriaId,
    estado,
  };

  const { data, isLoading, isError, refetch } = useGetSolicitudesQuery({
    page,
    per_page: perPage,
    ...activeFilters,
  });

  const { data: convData } = useGetConvocatoriasQuery(
    { per_page: 50 },
    { skip: !canConvocatorias },
  );

  const [exportarSolicitudes, { isLoading: exporting }] = useExportarSolicitudesMutation();
  const [deleteSolicitud, { isLoading: deleting }] = useDeleteSolicitudMutation();

  const items = data?.data ?? [];
  const meta = data?.meta;
  const resumen = data?.resumen_estados ?? {};
  const convocatorias = convData?.data ?? [];
  const activeDetailId = selectedId ?? (Number.isInteger(querySolicitudId) && querySolicitudId > 0 ? querySolicitudId : null);

  const closeDetail = () => {
    setSelectedId(null);
    if (searchParams.has("solicitud")) {
      const next = new URLSearchParams(searchParams);
      next.delete("solicitud");
      setSearchParams(next, { replace: true });
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportarSolicitudes(activeFilters).unwrap();
      if (!downloadBlob(blob, "solicitudes-preseleccion.xlsx")) return;
      notify.success("Archivo Excel descargado.");
    } catch {
      // El error ya lo notifica exportarSolicitudes vía handleQueryError.
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSolicitud(deleteTarget.id).unwrap();
      notify.success("Solicitud eliminada.");
      if (activeDetailId === deleteTarget.id) {
        closeDetail();
      }
      setDeleteTarget(null);
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Preselección</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Solicitudes
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Revisa postulaciones, programa entrevistas y formaliza nuevos ingresos.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<FileDownloadOutlinedIcon />}
          loading={exporting}
          onClick={handleExport}
          sx={{ alignSelf: { xs: "stretch", sm: "flex-end" }, flexShrink: 0 }}
        >
          Exportar a Excel
        </Button>
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1} data-tour="preseleccion-resumen" sx={{ flexWrap: "wrap", rowGap: 1 }}>
          <Chip
            label="Todas"
            variant={estado === "" ? "filled" : "outlined"}
            color={estado === "" ? "primary" : "default"}
            onClick={() => {
              setEstado("");
              setPage(1);
            }}
          />
          {ESTADO_SOLICITUD_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              label={`${opt.label} (${resumen[opt.value] ?? 0})`}
              color={estado === opt.value ? opt.color : "default"}
              variant={estado === opt.value ? "filled" : "outlined"}
              onClick={() => {
                setEstado((prev) => (prev === opt.value ? "" : opt.value));
                setPage(1);
              }}
            />
          ))}
        </Stack>

        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} data-tour="preseleccion-filtros">
          <TextField
            size="small"
            label="Buscar por código, aspirante o representante"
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
            label="Convocatoria"
            value={convocatoriaId}
            onChange={(e) => {
              setConvocatoriaId(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 220 } }}
          >
            <MenuItem value="">Todas</MenuItem>
            {convocatorias.map((conv) => (
              <MenuItem key={conv.id} value={String(conv.id)}>
                {conv.titulo}
              </MenuItem>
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
            sx={{ minWidth: { xs: "100%", md: 180 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {ESTADO_SOLICITUD_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Box data-tour="preseleccion-tabla">
          {isLoading ? (
            <Stack spacing={1.25}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} height={54} variant="rounded" />
              ))}
            </Stack>
          ) : isError ? (
            <LoadError message="No pudimos cargar las solicitudes de preselección." onRetry={refetch} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No hay solicitudes"
              text="Aún no se registran postulaciones con los filtros seleccionados."
            />
          ) : (
            <>
              <SolicitudesTable
                items={items}
                canRevisar={canRevisar}
                onOpenDetail={(item) => setSelectedId(item.id)}
                onDelete={setDeleteTarget}
              />
              {meta && (
                <PaginationBar
                  meta={meta}
                  page={page}
                  perPage={perPage}
                  perPageOptions={[15, 30, 50]}
                  noun="solicitudes"
                  selectId="solicitudes-per-page"
                  onPageChange={setPage}
                  onPerPageChange={(n) => {
                    setPerPage(n);
                    setPage(1);
                  }}
                />
              )}
            </>
          )}
        </Box>
      </Stack>

      <SolicitudDetallePanel
        open={Boolean(activeDetailId)}
        solicitudId={activeDetailId}
        canRevisar={canRevisar}
        canAceptar={canAceptar}
        onClose={closeDetail}
        onOpenEstado={(item) => setEstadoState((prev) => ({ open: true, item, seq: prev.seq + 1 }))}
        onOpenCitar={(item) => setCitarState((prev) => ({ open: true, item, seq: prev.seq + 1 }))}
        onOpenRechazar={(item) => setRechazarState((prev) => ({ open: true, item, seq: prev.seq + 1 }))}
        onOpenAceptar={(item) => setAcceptState((prev) => ({ open: true, item, seq: prev.seq + 1 }))}
      />

      <AceptarSolicitudPanel
        open={acceptState.open}
        solicitud={acceptState.item}
        formKey={`acc-${acceptState.item?.id ?? "x"}-${acceptState.seq}`}
        onClose={() => setAcceptState((prev) => ({ ...prev, open: false }))}
      />

      <CitarSolicitudDialog
        open={citarState.open}
        solicitud={citarState.item}
        formKey={`cit-${citarState.item?.id ?? "x"}-${citarState.seq}`}
        onClose={() => setCitarState((prev) => ({ ...prev, open: false }))}
      />

      <RechazarSolicitudDialog
        open={rechazarState.open}
        solicitud={rechazarState.item}
        formKey={`rec-${rechazarState.item?.id ?? "x"}-${rechazarState.seq}`}
        onClose={() => setRechazarState((prev) => ({ ...prev, open: false }))}
      />

      <CambiarEstadoDialog
        open={estadoState.open}
        solicitud={estadoState.item}
        formKey={`est-${estadoState.item?.id ?? "x"}-${estadoState.seq}`}
        onClose={() => setEstadoState((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar solicitud"
        text={`¿Seguro que deseas eliminar la solicitud ${deleteTarget?.codigo}?`}
        confirmLabel="Eliminar"
        color="error"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
