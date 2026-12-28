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
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import DateInput from "../../components/form/inputs/DateInput";
import LoadError from "../../components/ui/LoadError";
import ResponsivePanel from "../../components/ui/ResponsivePanel";
import { todayIsoDate } from "../../components/utils/dates";
import { INVALID_DATE } from "../../components/utils/dayjs";

/**
 * Module
 */
import { METODO_PAGO_LABELS, formatTasa } from "../finanzas/finanzasLabels";
import { useGetMisCuentasBancariasQuery, useReportarMiPagoMutation } from "./misFinanzasApi";

const TITLE_ID = "reportar-pago-panel-title";
const MAX_COMPROBANTE_BYTES = 5 * 1024 * 1024;
const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function metodosDeCuenta(cuenta) {
  if (!cuenta) return [];
  const lista = [];
  if (cuenta.acepta_pago_movil) lista.push("pago_movil");
  if (cuenta.acepta_transferencia) lista.push("transferencia");
  return lista;
}

function ReportarPagoFormBody({ cuentasData, tasaVigente, onClose, onReported, reportarPago, isSaving }) {
  const cuentas = cuentasData?.cuentas ?? [];
  const bancosVe = cuentasData?.bancos_ve ?? [];
  const primeraCuenta = cuentas[0] ?? null;

  const [cuentaId, setCuentaId] = useState(primeraCuenta ? String(primeraCuenta.id) : "");
  const [metodo, setMetodo] = useState(() => metodosDeCuenta(primeraCuenta)[0] ?? "pago_movil");
  const [bancoOrigen, setBancoOrigen] = useState("");
  const [referencia, setReferencia] = useState("");
  const [montoVes, setMontoVes] = useState("");
  const [fechaPago, setFechaPago] = useState(todayIsoDate);
  const [telefonoOrigen, setTelefonoOrigen] = useState("");
  const [cedulaOrigen, setCedulaOrigen] = useState("");
  const [observacion, setObservacion] = useState("");
  const [autoAplicar, setAutoAplicar] = useState(Boolean(cuentasData?.auto_aplicar_pagos_verificados));
  const [comprobante, setComprobante] = useState(null);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState({});

  const cuentaSel = cuentas.find((c) => String(c.id) === cuentaId) ?? null;
  const metodosDisponibles = metodosDeCuenta(cuentaSel);

  const montoNumerico = Number(montoVes.replace(",", "."));
  const tasaNumerica = Number(tasaVigente?.tasa ?? 0);
  const estimadoUsd = montoVes.trim() && Number.isFinite(montoNumerico) && montoNumerico > 0 && tasaNumerica > 0
    ? (montoNumerico / tasaNumerica).toFixed(2)
    : null;

  const handleCuentaChange = (nextId) => {
    setCuentaId(nextId);
    const nextCuenta = cuentas.find((c) => String(c.id) === nextId) ?? null;
    const permitidos = metodosDeCuenta(nextCuenta);
    if (permitidos.length > 0 && !permitidos.includes(metodo)) {
      setMetodo(permitidos[0]);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    setFileError("");
    if (file && file.size > MAX_COMPROBANTE_BYTES) {
      setComprobante(null);
      setFileError("El comprobante no puede superar 5 MB.");
      e.target.value = "";
      return;
    }
    setComprobante(file);
  };

  const fechaInvalida = !fechaPago || fechaPago === INVALID_DATE;
  const invalido = !cuentaSel || !metodosDisponibles.includes(metodo) || !bancoOrigen || referencia.trim().length < 6 || !montoVes.trim() || fechaInvalida;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (invalido) return;
    setErrors({});
    const setError = (field, { message }) => setErrors((prev) => ({ ...prev, [field]: message }));

    const res = await reportarPago({
      cuenta_bancaria_id: Number(cuentaId),
      metodo,
      banco_origen_codigo: bancoOrigen || null,
      referencia: referencia.trim(),
      monto_ves: montoVes.trim().replace(",", "."),
      fecha_pago: fechaPago,
      telefono_origen: telefonoOrigen.trim() || null,
      cedula_titular_origen: cedulaOrigen.trim() || null,
      observacion_representante: observacion.trim() || null,
      auto_aplicar_deudas: autoAplicar,
      comprobante,
      setError,
    });

    if (!res.error) {
      onReported?.(res.data?.data ?? null);
      onClose();
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
    >
      <Stack spacing={2} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        {cuentas.length === 0 ? (
          <Alert severity="warning">
            No hay cuentas bancarias activas configuradas para recibir reportes.
          </Alert>
        ) : (
          <>
            <FormControl size="small" fullWidth required>
              <InputLabel id="rp-cuenta-label">Cuenta bancaria destino</InputLabel>
              <Select
                labelId="rp-cuenta-label"
                label="Cuenta bancaria destino"
                value={cuentaId}
                disabled={isSaving}
                onChange={(e) => handleCuentaChange(e.target.value)}
              >
                {cuentas.map((c) => (
                  <MenuItem key={c.id} value={String(c.id)}>
                    {c.banco_codigo} · {c.banco_nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box sx={GRID_2_SX}>
              <FormControl size="small" fullWidth required>
                <InputLabel id="rp-metodo-label">Método de pago</InputLabel>
                <Select
                  labelId="rp-metodo-label"
                  label="Método de pago"
                  value={metodosDisponibles.includes(metodo) ? metodo : ""}
                  disabled={isSaving || metodosDisponibles.length === 0}
                  onChange={(e) => setMetodo(e.target.value)}
                >
                  {metodosDisponibles.map((m) => (
                    <MenuItem key={m} value={m}>
                      {METODO_PAGO_LABELS[m] ?? m}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth required error={Boolean(errors.banco_origen_codigo)}>
                <InputLabel id="rp-banco-origen-label">Banco de origen</InputLabel>
                <Select
                  labelId="rp-banco-origen-label"
                  label="Banco de origen"
                  value={bancoOrigen}
                  disabled={isSaving}
                  onChange={(e) => setBancoOrigen(e.target.value)}
                >
                  {bancosVe.map((b) => (
                    <MenuItem key={b.codigo} value={b.codigo}>
                      {b.codigo} · {b.nombre}
                    </MenuItem>
                  ))}
                </Select>
                {errors.banco_origen_codigo && <FormHelperText>{errors.banco_origen_codigo}</FormHelperText>}
              </FormControl>
            </Box>

            <TextField
              label="Referencia"
              size="small"
              required
              disabled={isSaving}
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              error={Boolean(errors.referencia)}
              helperText={errors.referencia || "Ingresa la referencia completa o al menos los últimos 6 dígitos."}
            />

            <Box sx={GRID_2_SX}>
              <TextField
                label="Monto pagado (Bs.)"
                size="small"
                required
                disabled={isSaving}
                value={montoVes}
                onChange={(e) => setMontoVes(e.target.value)}
                error={Boolean(errors.monto_ves)}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
                helperText={
                  errors.monto_ves ||
                  (estimadoUsd
                    ? `Equivalente estimado hoy: ≈ $${estimadoUsd} (tasa BCV ${formatTasa(tasaVigente.tasa)}). El monto final se calcula con la tasa BCV de la fecha del pago.`
                    : undefined)
                }
              />

              <DateInput
                label="Fecha del pago"
                size="small"
                fullWidth
                required
                disableFuture
                maxDate={todayIsoDate()}
                disabled={isSaving}
                value={fechaPago}
                onChange={setFechaPago}
                error={Boolean(errors.fecha_pago)}
                helperText={errors.fecha_pago}
              />
            </Box>

            <Box sx={GRID_2_SX}>
              <TextField
                label="Teléfono de origen (opcional)"
                size="small"
                disabled={isSaving}
                value={telefonoOrigen}
                onChange={(e) => setTelefonoOrigen(e.target.value)}
                error={Boolean(errors.telefono_origen)}
                helperText={errors.telefono_origen}
              />
              <TextField
                label="Cédula / RIF del titular (opcional)"
                size="small"
                disabled={isSaving}
                value={cedulaOrigen}
                onChange={(e) => setCedulaOrigen(e.target.value)}
                error={Boolean(errors.cedula_titular_origen)}
                helperText={errors.cedula_titular_origen}
              />
            </Box>

            <TextField
              label="Observación (opcional)"
              size="small"
              multiline
              minRows={2}
              disabled={isSaving}
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              error={Boolean(errors.observacion_representante)}
              helperText={errors.observacion_representante}
            />

            <Stack spacing={0.75}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
                <Button component="label" variant="outlined" size="small" startIcon={<UploadFileOutlinedIcon />} disabled={isSaving}>
                  {comprobante ? comprobante.name : "Adjuntar comprobante (opcional)"}
                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    aria-label="Comprobante de pago"
                    onChange={handleFileChange}
                  />
                </Button>
                {comprobante && (
                  <Button size="small" color="inherit" disabled={isSaving} onClick={() => setComprobante(null)}>
                    Quitar
                  </Button>
                )}
              </Stack>
              <Typography variant="caption" color={fileError || errors.comprobante ? "error" : "textSecondary"}>
                {fileError || errors.comprobante || "Formatos admitidos: JPG, PNG, WebP o PDF (máx. 5 MB)."}
              </Typography>
            </Stack>

            <Box sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface" }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={autoAplicar}
                    disabled={isSaving}
                    onChange={(e) => setAutoAplicar(e.target.checked)}
                  />
                }
                label="Aplicar automáticamente a mis deudas abiertas al verificarse"
              />
              <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                Si lo desactivas, el saldo verificado quedará disponible en tu monedero para que tú elijas qué deuda pagar.
              </Typography>
            </Box>
          </>
        )}
      </Stack>

      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        <Button onClick={onClose} disabled={isSaving}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={isSaving || invalido}>
          {isSaving ? "Enviando..." : "Reportar pago"}
        </Button>
      </Stack>
    </Box>
  );
}

/**
 * Panel lateral (escritorio) / pantalla completa (móvil) para reportar un pago.
 * Mantiene `ResponsivePanel` siempre montado; `key={openKey}` reinicia el formulario al abrir.
 */
export default function ReportarPagoPanel({ open, openKey = 0, resumen, onClose, onReported }) {
  const { data: cuentasData, isLoading, isError, refetch } = useGetMisCuentasBancariasQuery(undefined, {
    skip: !open,
  });
  const [reportarPago, { isLoading: isSaving }] = useReportarMiPagoMutation();

  return (
    <ResponsivePanel open={open} onClose={isSaving ? undefined : onClose} labelledBy={TITLE_ID} width={580}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          py: 2,
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Typography id={TITLE_ID} variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
          Reportar pago
        </Typography>
        <IconButton onClick={onClose} disabled={isSaving} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      {isLoading ? (
        <Box sx={{ p: 3, flex: 1 }}>
          <Skeleton variant="rounded" height={280} />
        </Box>
      ) : isError || !cuentasData ? (
        <Box sx={{ p: 3, flex: 1 }}>
          <LoadError title="No se pudieron cargar las cuentas bancarias" onRetry={refetch} />
        </Box>
      ) : (
        <ReportarPagoFormBody
          key={openKey}
          cuentasData={cuentasData}
          tasaVigente={resumen?.tasa_vigente ?? null}
          onClose={onClose}
          onReported={onReported}
          reportarPago={reportarPago}
          isSaving={isSaving}
        />
      )}
    </ResponsivePanel>
  );
}
