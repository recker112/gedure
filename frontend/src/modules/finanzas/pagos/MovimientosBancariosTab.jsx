/**
 * React
 */
import { useState } from "react";

/**
 * React Hook Form
 */
import { FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";
import { InputHook } from "../../../components/form/inputs/InputHook";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { formatDate } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import {
  useGetCuentasBancariasQuery,
  useGetMovimientosBancariosQuery,
  useIgnorarMovimientoMutation,
  useRestaurarMovimientoMutation,
} from "../finanzasApi";
import { ESTADO_MOVIMIENTO_BANCARIO_META, formatMonto } from "../finanzasLabels";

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

function IgnorarMovimientoFormBody({ movRef, isIgnorando, onSubmit, onCancel }) {
  const methods = useForm({ defaultValues: { motivo_ignorado: "" } });
  const motivo = useWatch({ control: methods.control, name: "motivo_ignorado" }) ?? "";

  const onValid = async (values) => {
    methods.clearErrors();
    await onSubmit(values.motivo_ignorado.trim(), methods.setError);
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle>Ignorar movimiento {movRef}</DialogTitle>
        <DialogContent dividers>
          <InputHook
            name="motivo_ignorado"
            label="Motivo"
            size="small"
            fullWidth
            required
            multiline
            minRows={2}
            placeholder="Ej. Depósito ajeno al plantel"
            rules={{
              validate: (v) => String(v ?? "").trim().length >= 3 || "Mínimo 3 caracteres.",
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onCancel} disabled={isIgnorando}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={isIgnorando || motivo.trim().length < 3}>
            {isIgnorando ? "Guardando..." : "Confirmar"}
          </Button>
        </DialogActions>
      </Box>
    </FormProvider>
  );
}

export default function MovimientosBancariosTab() {
  const can = useCanAccess();
  const canVerificar = can({ permission: "finanzas.pago.verificar" });

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState("");
  const [cuentaId, setCuentaId] = useState("");
  const [estado, setEstado] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [ignorarDialog, setIgnorarDialog] = useState({ open: false, openKey: 0, movId: null, ref: "" });

  const { data: cuentas = [] } = useGetCuentasBancariasQuery({});
  const { data, isLoading, isError, refetch } = useGetMovimientosBancariosQuery({
    page,
    per_page: perPage,
    search,
    cuenta_bancaria_id: cuentaId,
    estado,
    fecha_desde: fechaDesde,
    fecha_hasta: fechaHasta,
  });
  const [ignorar, { isLoading: isIgnorando }] = useIgnorarMovimientoMutation();
  const [restaurar, { isLoading: isRestaurando }] = useRestaurarMovimientoMutation();

  const items = data?.items ?? [];
  const meta = data?.meta ?? { current_page: 1, last_page: 1 };

  const resetPageAnd = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const handleConfirmIgnorar = async (motivoIgnorado, setError) => {
    const movId = ignorarDialog.movId;
    if (!movId) return;
    const res = await ignorar({ id: movId, body: { motivo_ignorado: motivoIgnorado }, setError });
    if (!res.error) setIgnorarDialog((p) => ({ ...p, open: false, movId: null, ref: "" }));
  };

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))" },
          gap: 1.25,
        }}
      >
        <TextField
          size="small"
          placeholder="Referencia o descripción..."
          aria-label="Buscar movimiento bancario"
          value={search}
          onChange={(e) => resetPageAnd(setSearch)(e.target.value)}
        />
        <FormControl size="small" fullWidth>
          <InputLabel id="mov-cuenta-label">Cuenta</InputLabel>
          <Select labelId="mov-cuenta-label" label="Cuenta" value={cuentaId} onChange={(e) => resetPageAnd(setCuentaId)(e.target.value)}>
            <MenuItem value="">Todas</MenuItem>
            {cuentas.map((c) => (
              <MenuItem key={c.id} value={String(c.id)}>{c.banco_nombre}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" fullWidth>
          <InputLabel id="mov-estado-label">Estado</InputLabel>
          <Select labelId="mov-estado-label" label="Estado" value={estado} onChange={(e) => resetPageAnd(setEstado)(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_MOVIMIENTO_BANCARIO_META).map(([k, m]) => (
              <MenuItem key={k} value={k}>{m.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <DateInput size="small" label="Desde" value={fechaDesde} onChange={resetPageAnd(setFechaDesde)} />
        <DateInput size="small" label="Hasta" value={fechaHasta} onChange={resetPageAnd(setFechaHasta)} />
      </Box>

      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : isError ? (
        <LoadError title="No se pudieron cargar los movimientos bancarios" onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hay movimientos bancarios"
          text="Carga un estado de cuenta en la pestaña Conciliación bancaria para ver los créditos importados."
        />
      ) : (
        <>
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" aria-label="Movimientos bancarios" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <Box component="thead">
                <Box component="tr">
                  <Box component="th" sx={TH_SX}>Fecha</Box>
                  <Box component="th" sx={TH_SX}>Referencia</Box>
                  <Box component="th" sx={TH_SX}>Monto</Box>
                  <Box component="th" sx={TH_SX}>Concepto / Vínculo</Box>
                  <Box component="th" sx={TH_SX}>Estado</Box>
                  <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acciones</Box>
                </Box>
              </Box>
              <Box component="tbody">
                {items.map((row) => {
                  const st = ESTADO_MOVIMIENTO_BANCARIO_META[row.estado] ?? { label: row.estado, color: "default" };
                  return (
                    <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                      <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap" }}>{formatDate(row.fecha_movimiento)}</Box>
                      <Box component="td" sx={{ ...TD_SX, fontFamily: "monospace" }}>
                        {row.referencia}
                        {row.referencia_secundaria && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontFamily: "monospace" }}>
                            {row.referencia_secundaria}
                          </Typography>
                        )}
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}>
                        {formatMonto(row.monto_ves, "VES")}
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Typography variant="body2">{row.descripcion ?? "—"}</Typography>
                        {row.pago_reportado?.representante && (
                          <Typography variant="caption" color="success.main" sx={{ display: "block" }}>
                            Conciliado con {row.pago_reportado.representante.name}
                          </Typography>
                        )}
                        {row.motivo_ignorado && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                            Ignorado: {row.motivo_ignorado}
                          </Typography>
                        )}
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" color={st.color} variant="outlined" label={st.label} />
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                        {canVerificar && row.estado === "disponible" && (
                          <Button
                            size="small"
                            onClick={() => setIgnorarDialog((p) => ({ open: true, openKey: p.openKey + 1, movId: row.id, ref: row.referencia }))}
                          >
                            Ignorar
                          </Button>
                        )}
                        {canVerificar && row.estado === "ignorado" && (
                          <Button size="small" disabled={isRestaurando} onClick={() => restaurar(row.id)}>
                            Restaurar
                          </Button>
                        )}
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
            noun="movimientos"
            selectId="movimientos-bancarios-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
          />
        </>
      )}

      <ResponsiveDialog open={ignorarDialog.open} onClose={() => setIgnorarDialog((p) => ({ ...p, open: false }))} maxWidth="xs" fullWidth>
        <IgnorarMovimientoFormBody
          key={ignorarDialog.openKey}
          movRef={ignorarDialog.ref}
          isIgnorando={isIgnorando}
          onSubmit={handleConfirmIgnorar}
          onCancel={() => setIgnorarDialog((p) => ({ ...p, open: false }))}
        />
      </ResponsiveDialog>
    </Stack>
  );
}
