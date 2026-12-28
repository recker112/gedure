/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

/**
 * Components
 */
import DateInput from "../../components/form/inputs/DateInput";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import { formatDate, formatDateTime } from "../../components/utils/dates";
import { downloadBlob, openBlobInNewTab } from "../../components/utils/downloadBlob";

/**
 * Module
 */
import {
  ESTADO_PAGO_META,
  METODO_PAGO_LABELS,
  TIPO_VERIFICACION_LABELS,
  formatMonto,
  formatTasa,
} from "../finanzas/finanzasLabels";
import MisCuentasBancariasCards from "./MisCuentasBancariasCards";
import {
  useCancelarMiPagoMutation,
  useDescargarMiComprobanteMutation,
  useGetMisCuentasBancariasQuery,
  useGetMisPagosQuery,
} from "./misFinanzasApi";

/**
 * Sección de cuentas bancarias del plantel e historial paginado de pagos reportados.
 */
export default function MisPagosSection({ canCreate = false, onReportarPago }) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [estado, setEstado] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [cancelarDlg, setCancelarDlg] = useState({ open: false, pago: null });

  const { data: cuentasData, isLoading: loadingCuentas } = useGetMisCuentasBancariasQuery();
  const { data, isLoading, isError, error, refetch } = useGetMisPagosQuery({
    page,
    per_page: perPage,
    estado,
    fecha_desde: fechaDesde,
    fecha_hasta: fechaHasta,
  });
  const [descargarComp, { isLoading: isAbriendo }] = useDescargarMiComprobanteMutation();
  const [cancelarPago, { isLoading: isCancelando }] = useCancelarMiPagoMutation();

  const items = data?.items ?? [];
  const hasFilters = Boolean(estado || fechaDesde || fechaHasta);

  const resetPageAnd = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const handleComprobante = async (pago, download) => {
    const res = await descargarComp({ id: pago.id, download });
    if (res.data) {
      const nombre = pago.comprobante_nombre || `comprobante-${pago.id}`;
      if (download) downloadBlob(res.data, nombre);
      else openBlobInNewTab(res.data, nombre);
    }
  };

  const handleConfirmCancelar = async () => {
    const id = cancelarDlg.pago?.id;
    if (!id) return;
    const res = await cancelarPago(id);
    if (!res.error) setCancelarDlg({ open: false, pago: null });
  };

  return (
    <Stack spacing={3}>
      <MisCuentasBancariasCards cuentas={cuentasData?.cuentas ?? []} isLoading={loadingCuentas} />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" },
          gap: 1.5,
        }}
      >
        <FormControl size="small" fullWidth>
          <InputLabel id="mis-pagos-estado-label">Estado</InputLabel>
          <Select
            labelId="mis-pagos-estado-label"
            label="Estado"
            value={estado}
            onChange={(e) => resetPageAnd(setEstado)(e.target.value)}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_PAGO_META).map(([k, m]) => (
              <MenuItem key={k} value={k}>
                {m.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <DateInput size="small" label="Desde" value={fechaDesde} onChange={resetPageAnd(setFechaDesde)} />
        <DateInput size="small" label="Hasta" value={fechaHasta} onChange={resetPageAnd(setFechaHasta)} />
      </Box>

      {isLoading && <Skeleton variant="rounded" height={200} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title="No tienes pagos reportados"
          text={
            hasFilters
              ? "No se encontraron reportes con los filtros seleccionados."
              : "Cuando realices una transferencia o Pago Móvil al plantel, repórtalo aquí para su verificación."
          }
          action={
            !hasFilters && canCreate && onReportarPago ? (
              <Button variant="contained" size="small" onClick={onReportarPago}>
                Reportar pago
              </Button>
            ) : undefined
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          <Stack spacing={1.5}>
            {items.map((pago) => {
              const st = ESTADO_PAGO_META[pago.estado] ?? { label: pago.estado, color: "default" };
              const cancelable = canCreate && ["pendiente", "en_revision"].includes(pago.estado);

              return (
                <Box
                  key={pago.id}
                  sx={{
                    p: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1.5,
                    bgcolor: "background.surface",
                    minWidth: 0,
                  }}
                >
                  <Stack spacing={1.25}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      sx={{ justifyContent: "space-between" }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {METODO_PAGO_LABELS[pago.metodo] ?? pago.metodo}
                            {pago.cuenta_bancaria?.banco_nombre ? ` · ${pago.cuenta_bancaria.banco_nombre}` : ""}
                          </Typography>
                          <Chip size="small" color={st.color} variant="outlined" label={st.label} />
                          {pago.tipo_verificacion && (
                            <Chip
                              size="small"
                              variant="outlined"
                              label={`Verificación ${(TIPO_VERIFICACION_LABELS[pago.tipo_verificacion] ?? pago.tipo_verificacion).toLowerCase()}`}
                            />
                          )}
                        </Stack>

                        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, fontFamily: "monospace", overflowWrap: "anywhere" }}>
                          Ref. {pago.referencia}
                          {pago.banco_origen_nombre ? ` · Desde ${pago.banco_origen_nombre}` : ""}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                          Fecha de pago: {formatDate(pago.fecha_pago)} · Reportado: {formatDateTime(pago.created_at)}
                        </Typography>
                        {pago.observacion_representante && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                            Nota: {pago.observacion_representante}
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
                        <Typography variant="body1" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                          {formatMonto(pago.monto_ves, "VES")}
                        </Typography>
                        {pago.estado === "verificado" && pago.monto_usd_acreditado && (
                          <>
                            <Typography
                              variant="caption"
                              sx={{ display: "block", fontWeight: 600, color: "success.main", fontVariantNumeric: "tabular-nums" }}
                            >
                              Acreditado: {formatMonto(pago.monto_usd_acreditado, "USD")}
                            </Typography>
                            <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                              {formatTasa(pago.tasa_bcv)}
                            </Typography>
                          </>
                        )}
                      </Box>
                    </Stack>

                    {pago.motivo_revision && <Alert severity="info">{pago.motivo_revision}</Alert>}
                    {pago.motivo_rechazo && (
                      <Alert severity="error">Motivo de rechazo: {pago.motivo_rechazo}</Alert>
                    )}

                    {(pago.tiene_comprobante || cancelable) && (
                      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                        {pago.tiene_comprobante && (
                          <>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<OpenInNewIcon />}
                              disabled={isAbriendo}
                              onClick={() => handleComprobante(pago, false)}
                            >
                              Ver comprobante
                            </Button>
                            <Button
                              size="small"
                              variant="text"
                              startIcon={<DownloadOutlinedIcon />}
                              disabled={isAbriendo}
                              onClick={() => handleComprobante(pago, true)}
                            >
                              Descargar
                            </Button>
                          </>
                        )}
                        {cancelable && (
                          <Button
                            size="small"
                            color="error"
                            disabled={isCancelando}
                            onClick={() => setCancelarDlg({ open: true, pago })}
                          >
                            Cancelar reporte
                          </Button>
                        )}
                      </Stack>
                    )}
                  </Stack>
                </Box>
              );
            })}
          </Stack>

          <PaginationBar
            meta={data?.meta}
            page={page}
            perPage={perPage}
            noun="pagos"
            selectId="mis-pagos-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
        </>
      )}

      <ConfirmDialog
        open={cancelarDlg.open}
        title="¿Cancelar reporte de pago?"
        text={
          cancelarDlg.pago
            ? `Se cancelará el reporte con referencia ${cancelarDlg.pago.referencia} por ${formatMonto(cancelarDlg.pago.monto_ves, "VES")}. Podrás reportarlo nuevamente si fue un error.`
            : ""
        }
        confirmLabel="Sí, cancelar reporte"
        color="error"
        loading={isCancelando}
        onConfirm={handleConfirmCancelar}
        onClose={() => setCancelarDlg({ open: false, pago: null })}
      />
    </Stack>
  );
}
