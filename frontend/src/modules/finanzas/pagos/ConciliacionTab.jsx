/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import SyncIcon from "@mui/icons-material/Sync";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { formatDateTime } from "../../../components/utils/dates";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import {
  useDescargarPlantillaConciliacionMutation,
  useGetConciliacionesQuery,
  useGetCuentasBancariasQuery,
  useReconciliarPagosMutation,
} from "../finanzasApi";
import { ESTADO_CONCILIACION_META } from "../finanzasLabels";
import ConciliacionBanner from "./ConciliacionBanner";
import ConciliacionDialog from "./ConciliacionDialog";

const TH_SX = {
  fontSize: "11.5px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "text.secondary",
  borderBottom: 1,
  borderColor: "text.primary",
  px: 1.5,
  py: 1.25,
  whiteSpace: "nowrap",
};

const TD_SX = {
  px: 1.5,
  py: 1.4,
  borderBottom: 1,
  borderColor: "divider",
  verticalAlign: "middle",
};

export default function ConciliacionTab() {
  const can = useCanAccess();
  const canCrear = can({ permission: "finanzas.conciliacion.create" });
  const canVerificar = can({ permission: "finanzas.pago.verificar" });

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [dialog, setDialog] = useState({ open: false, openKey: 0 });
  const [incidenciasItem, setIncidenciasItem] = useState(null);
  const [activa, setActiva] = useState(null);

  const { data: cuentas = [] } = useGetCuentasBancariasQuery({});
  const { data, isLoading, isError, refetch } = useGetConciliacionesQuery({ page, per_page: perPage });
  const [descargarPlantilla] = useDescargarPlantillaConciliacionMutation();
  const [reconciliar, { isLoading: isReconciliando }] = useReconciliarPagosMutation();

  const items = data?.items ?? [];
  const meta = data?.meta ?? { current_page: 1, last_page: 1 };
  const bannerItem = activa ?? items.find((i) => i.estado === "pendiente" || i.estado === "procesando") ?? null;

  const handlePlantilla = async (formato) => {
    const res = await descargarPlantilla(formato);
    if (res.data) downloadBlob(res.data, `plantilla_estado_cuenta.${formato}`);
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1.25} sx={{ flexWrap: "wrap", rowGap: 1 }}>
        {canCrear && (
          <>
            <Button
              variant="contained"
              startIcon={<UploadFileOutlinedIcon />}
              disabled={cuentas.length === 0}
              onClick={() => setDialog((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            >
              Cargar estado de cuenta
            </Button>
            <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={() => handlePlantilla("xlsx")}>
              Plantilla Excel
            </Button>
            <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={() => handlePlantilla("csv")}>
              Plantilla CSV
            </Button>
          </>
        )}
        {canVerificar && (
          <Button variant="outlined" startIcon={<SyncIcon />} disabled={isReconciliando} onClick={() => reconciliar({})}>
            {isReconciliando ? "Re-conciliando..." : "Re-conciliar pendientes"}
          </Button>
        )}
      </Stack>

      {bannerItem && (
        <ConciliacionBanner
          conciliacionInicial={bannerItem}
          onFinished={() => {
            setActiva(null);
            refetch();
          }}
        />
      )}

      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : isError ? (
        <LoadError title="No se pudo cargar el historial de conciliaciones" onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Aún no hay conciliaciones registradas"
          text="Sube un estado de cuenta bancario (BDV en PDF/Excel, Bicentenario o plantilla genérica) para conciliar pagos automáticamente."
        />
      ) : (
        <>
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" aria-label="Historial de conciliaciones" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <Box component="thead">
                <Box component="tr">
                  <Box component="th" sx={TH_SX}>Archivo / Cuenta</Box>
                  <Box component="th" sx={TH_SX}>Estado</Box>
                  <Box component="th" sx={TH_SX}>Movimientos</Box>
                  <Box component="th" sx={TH_SX}>Pagos</Box>
                  <Box component="th" sx={TH_SX}>Fecha</Box>
                  <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Incidencias</Box>
                </Box>
              </Box>
              <Box component="tbody">
                {items.map((row) => {
                  const st = ESTADO_CONCILIACION_META[row.estado] ?? { label: row.estado, color: "default" };
                  const numInc = row.detalle_incidencias?.length ?? 0;
                  return (
                    <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                      <Box component="td" sx={TD_SX}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.archivo_nombre}</Typography>
                        <Typography variant="caption" color="textSecondary">{row.cuenta_bancaria?.banco_nombre ?? "—"}</Typography>
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" color={st.color} variant="outlined" label={st.label} />
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, fontSize: 13 }}>
                        {row.movimientos_nuevos} nuevos · {row.movimientos_duplicados} dup.
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, fontSize: 13 }}>
                        {row.pagos_conciliados} conciliados · {row.pagos_ambiguos} rev.
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap", fontSize: 13 }}>
                        {formatDateTime(row.created_at)}
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, textAlign: "right" }}>
                        {numInc > 0 ? (
                          <Button size="small" onClick={() => setIncidenciasItem(row)}>Ver ({numInc})</Button>
                        ) : "—"}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Box>

          <PaginationBar
            meta={meta}
            page={page}
            perPage={perPage}
            perPageOptions={[20, 50, 100]}
            noun="conciliaciones"
            selectId="conciliaciones-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
          />
        </>
      )}

      <ConciliacionDialog
        openKey={dialog.openKey}
        open={dialog.open}
        cuentas={cuentas}
        onClose={() => setDialog((prev) => ({ ...prev, open: false }))}
        onEnqueued={(created) => {
          setActiva(created);
          refetch();
        }}
      />

      <ResponsiveDialog open={Boolean(incidenciasItem)} onClose={() => setIncidenciasItem(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Incidencias de {incidenciasItem?.archivo_nombre ?? ""}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1}>
            {(incidenciasItem?.detalle_incidencias ?? []).map((inc, idx) => (
              <Typography key={idx} variant="body2">
                {inc.fila ? `Fila ${inc.fila}: ` : inc.referencia ? `Ref. ${inc.referencia}: ` : ""}
                {inc.motivo}
              </Typography>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIncidenciasItem(null)}>Cerrar</Button>
        </DialogActions>
      </ResponsiveDialog>
    </Stack>
  );
}
