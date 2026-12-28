/**
 * React
 */
import { useState } from "react";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import {
  useAbrirConvocatoriaMutation,
  useCerrarConvocatoriaMutation,
  useDeleteConvocatoriaMutation,
  useGetConvocatoriasQuery,
} from "../api/preseleccionApi";
import { ESTADO_CONVOCATORIA_OPTIONS } from "../preseleccionLabels";
import ConvocatoriaPanel from "./ConvocatoriaPanel";
import ConvocatoriasTable from "./ConvocatoriasTable";

export default function ConvocatoriasPage() {
  useTitleHook("Convocatorias de preselección");
  const dispatch = useDispatch();
  const can = useCanAccess();
  const canUpdate = can({ permission: "preseleccion.convocatoria.update" });

  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [panelState, setPanelState] = useState({ open: false, id: null, seq: 0 });
  const [confirmState, setConfirmState] = useState({ open: false, action: null, item: null });

  const { data, isLoading, isError, refetch } = useGetConvocatoriasQuery({
    page,
    per_page: perPage,
    search: search.trim(),
    estado,
  });

  const [abrirConvocatoria, { isLoading: opening }] = useAbrirConvocatoriaMutation();
  const [cerrarConvocatoria, { isLoading: closing }] = useCerrarConvocatoriaMutation();
  const [deleteConvocatoria, { isLoading: deleting }] = useDeleteConvocatoriaMutation();

  const items = data?.data ?? [];
  const meta = data?.meta;

  const openCreate = () => {
    setPanelState((prev) => ({ open: true, id: null, seq: prev.seq + 1 }));
  };

  const openEdit = (item) => {
    setPanelState((prev) => ({ open: true, id: item.id, seq: prev.seq + 1 }));
  };

  const handleConfirm = async () => {
    const { action, item } = confirmState;
    if (!item || !action) return;

    try {
      if (action === "abrir") {
        await abrirConvocatoria(item.id).unwrap();
        notify.success("Convocatoria abierta para recibir solicitudes.");
      } else if (action === "cerrar") {
        await cerrarConvocatoria(item.id).unwrap();
        notify.success("Convocatoria cerrada.");
      } else if (action === "eliminar") {
        await deleteConvocatoria(item.id).unwrap();
        notify.success("Convocatoria eliminada.");
      }
      setConfirmState({ open: false, action: null, item: null });
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const confirmBusy = opening || closing || deleting;
  const confirmCopy =
    confirmState.action === "abrir"
      ? {
          title: "Abrir convocatoria",
          text: `«${confirmState.item?.titulo}» comenzará a mostrarse en la web pública para recibir postulaciones.`,
          label: "Abrir convocatoria",
          color: "primary",
        }
      : confirmState.action === "cerrar"
        ? {
            title: "Cerrar convocatoria",
            text: `«${confirmState.item?.titulo}» dejará de aceptar nuevas solicitudes públicas.`,
            label: "Cerrar",
            color: "warning",
          }
        : {
            title: "Eliminar convocatoria",
            text: `¿Seguro que deseas eliminar «${confirmState.item?.titulo}»?`,
            label: "Eliminar",
            color: "error",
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
            Convocatorias
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Configura las fechas, instrucciones y cupos por grado para recibir nuevos ingresos.
          </Typography>
        </Box>
        {canUpdate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreate}
            sx={{ alignSelf: { xs: "stretch", sm: "flex-end" }, flexShrink: 0 }}
          >
            Nueva convocatoria
          </Button>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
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
            sx={{ minWidth: { xs: "100%", md: 180 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {ESTADO_CONVOCATORIA_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {isLoading ? (
          <Stack spacing={1.25}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={54} variant="rounded" />
            ))}
          </Stack>
        ) : isError ? (
          <LoadError message="No pudimos cargar las convocatorias." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No hay convocatorias"
            text="Crea la primera convocatoria para habilitar la preselección en la web pública."
          />
        ) : (
          <>
            <ConvocatoriasTable
              items={items}
              canUpdate={canUpdate}
              onEdit={openEdit}
              onConfirmAction={(action, item) => setConfirmState({ open: true, action, item })}
            />
            {meta && (
              <PaginationBar
                meta={meta}
                page={page}
                perPage={perPage}
                perPageOptions={[15, 30, 50]}
                noun="convocatorias"
                selectId="convocatorias-per-page"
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

      <ConvocatoriaPanel
        open={panelState.open}
        convocatoriaId={panelState.id}
        formKey={`conv-${panelState.id ?? "new"}-${panelState.seq}`}
        onClose={() => setPanelState((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmCopy.title}
        text={confirmCopy.text}
        confirmLabel={confirmCopy.label}
        color={confirmCopy.color}
        loading={confirmBusy}
        onConfirm={handleConfirm}
        onClose={() => setConfirmState({ open: false, action: null, item: null })}
      />
    </Box>
  );
}
