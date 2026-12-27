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
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SyncIcon from "@mui/icons-material/Sync";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { formatDate } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import {
  useGetCuentasBancariasQuery,
  useGetPagosReportadosQuery,
  useReconciliarPagosMutation,
} from "../finanzasApi";
import {
  ESTADO_PAGO_META,
  METODO_PAGO_LABELS,
  formatMonto,
} from "../finanzasLabels";
import PagoDetalleDialog from "./PagoDetalleDialog";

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

export default function PagosReportadosTab() {
  const can = useCanAccess();
  const canVerificar = can({ permission: "finanzas.pago.verificar" });

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("por_revisar");
  const [cuentaId, setCuentaId] = useState("");
  const [metodo, setMetodo] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [dialog, setDialog] = useState({ open: false, pagoId: null, openKey: 0 });

  const { data: cuentas = [] } = useGetCuentasBancariasQuery({});
  const { data, isLoading, isError, refetch } = useGetPagosReportadosQuery({
    page,
    per_page: perPage,
    search,
    estado,
    cuenta_bancaria_id: cuentaId,
    metodo,
    fecha_desde: fechaDesde,
    fecha_hasta: fechaHasta,
  });
  const [reconciliar, { isLoading: isReconciliando }] = useReconciliarPagosMutation();

  const items = data?.items ?? [];
  const resumen = data?.resumen ?? {};
  const meta = data?.meta ?? { current_page: 1, last_page: 1, total: 0 };

  const openDetalle = (pagoId) => setDialog((prev) => ({ open: true, pagoId, openKey: prev.openKey + 1 }));
  const closeDetalle = () => setDialog((prev) => ({ ...prev, open: false }));

  const resetPageAnd = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
        <Chip size="small" color="warning" variant="outlined" label={`Pendientes: ${resumen.pendiente ?? 0}`} onClick={() => resetPageAnd(setEstado)("pendiente")} />
        <Chip size="small" color="info" variant="outlined" label={`En revisión: ${resumen.en_revision ?? 0}`} onClick={() => resetPageAnd(setEstado)("en_revision")} />
        <Chip size="small" color="success" variant="outlined" label={`Verificados: ${resumen.verificado ?? 0}`} onClick={() => resetPageAnd(setEstado)("verificado")} />
        <Chip size="small" color="error" variant="outlined" label={`Rechazados: ${resumen.rechazado ?? 0}`} onClick={() => resetPageAnd(setEstado)("rechazado")} />
      </Stack>

      <Stack
        direction={{ xs: "column", lg: "row" }}
        spacing={1.5}
        sx={{ alignItems: { lg: "center" }, justifyContent: "space-between" }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(6, minmax(0, 1fr))" },
            gap: 1.25,
            flex: 1,
            minWidth: 0,
          }}
        >
          <TextField
            size="small"
            placeholder="Referencia o representante..."
            aria-label="Buscar pago"
            value={search}
            onChange={(e) => resetPageAnd(setSearch)(e.target.value)}
          />
          <FormControl size="small" fullWidth>
            <InputLabel id="pagos-estado-label">Estado</InputLabel>
            <Select labelId="pagos-estado-label" label="Estado" value={estado} onChange={(e) => resetPageAnd(setEstado)(e.target.value)}>
              <MenuItem value="por_revisar">Por revisar</MenuItem>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(ESTADO_PAGO_META).map(([k, m]) => (
                <MenuItem key={k} value={k}>{m.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel id="pagos-cuenta-label">Cuenta</InputLabel>
            <Select labelId="pagos-cuenta-label" label="Cuenta" value={cuentaId} onChange={(e) => resetPageAnd(setCuentaId)(e.target.value)}>
              <MenuItem value="">Todas</MenuItem>
              {cuentas.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>{c.banco_nombre}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel id="pagos-metodo-label">Método</InputLabel>
            <Select labelId="pagos-metodo-label" label="Método" value={metodo} onChange={(e) => resetPageAnd(setMetodo)(e.target.value)}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(METODO_PAGO_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <DateInput size="small" label="Desde" value={fechaDesde} onChange={resetPageAnd(setFechaDesde)} />
          <DateInput size="small" label="Hasta" value={fechaHasta} onChange={resetPageAnd(setFechaHasta)} />
        </Box>

        {canVerificar && (
          <Button
            variant="outlined"
            startIcon={<SyncIcon />}
            disabled={isReconciliando}
            onClick={() => reconciliar({ body: cuentaId ? { cuenta_bancaria_id: Number(cuentaId) } : {} })}
            sx={{ flexShrink: 0 }}
          >
            {isReconciliando ? "Re-conciliando..." : "Re-conciliar"}
          </Button>
        )}
      </Stack>

      {isLoading ? (
        <Skeleton variant="rounded" height={240} />
      ) : isError ? (
        <LoadError title="No se pudieron cargar los pagos reportados" onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hay pagos para mostrar"
          text="Ajusta los filtros o espera a que los representantes reporten nuevos pagos."
        />
      ) : (
        <>
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" aria-label="Pagos reportados" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <Box component="thead">
                <Box component="tr">
                  <Box component="th" sx={TH_SX}>Representante</Box>
                  <Box component="th" sx={TH_SX}>Referencia / Método</Box>
                  <Box component="th" sx={TH_SX}>Monto</Box>
                  <Box component="th" sx={TH_SX}>Fecha</Box>
                  <Box component="th" sx={TH_SX}>Estado</Box>
                  <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acción</Box>
                </Box>
              </Box>
              <Box component="tbody">
                {items.map((row) => {
                  const st = ESTADO_PAGO_META[row.estado] ?? { label: row.estado, color: "default" };
                  return (
                    <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                      <Box component="td" sx={TD_SX}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.representante?.name ?? "—"}</Typography>
                        <Typography variant="caption" color="textSecondary">{row.representante?.username ?? ""}</Typography>
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Typography variant="body2" sx={{ fontFamily: "monospace" }}>{row.referencia}</Typography>
                        <Typography variant="caption" color="textSecondary">{METODO_PAGO_LABELS[row.metodo] ?? row.metodo}</Typography>
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}>
                        {formatMonto(row.monto_ves, "VES")}
                        {row.monto_usd_acreditado && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontFamily: "monospace" }}>
                            {formatMonto(row.monto_usd_acreditado, "USD")}
                          </Typography>
                        )}
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap" }}>{formatDate(row.fecha_pago)}</Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" color={st.color} variant="outlined" label={st.label} />
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                        <Button size="small" onClick={() => openDetalle(row.id)}>Ver detalle</Button>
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
            noun="pagos"
            selectId="pagos-reportados-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
          />
        </>
      )}

      <PagoDetalleDialog
        openKey={dialog.openKey}
        open={dialog.open}
        pagoId={dialog.pagoId}
        onClose={closeDetalle}
      />
    </Stack>
  );
}
