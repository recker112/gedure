/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import { DateHook } from "../../components/form/inputs/DateHook";
import { InputHook } from "../../components/form/inputs/InputHook";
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

  const methods = useForm({
    defaultValues: {
      cuenta_bancaria_id: primeraCuenta ? String(primeraCuenta.id) : "",
      metodo: metodosDeCuenta(primeraCuenta)[0] ?? "pago_movil",
      banco_origen_codigo: "",
      referencia: "",
      monto_ves: "",
      fecha_pago: todayIsoDate(),
      telefono_origen: "",
      cedula_titular_origen: "",
      observacion_representante: "",
      auto_aplicar_deudas: Boolean(cuentasData?.auto_aplicar_pagos_verificados),
      comprobante: null,
    },
  });

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = methods;

  const cuentaId = useWatch({ control, name: "cuenta_bancaria_id" });
  const metodo = useWatch({ control, name: "metodo" });
  const bancoOrigen = useWatch({ control, name: "banco_origen_codigo" });
  const referencia = useWatch({ control, name: "referencia" }) ?? "";
  const montoVes = useWatch({ control, name: "monto_ves" }) ?? "";
  const fechaPago = useWatch({ control, name: "fecha_pago" });

  const cuentaSel = cuentas.find((c) => String(c.id) === cuentaId) ?? null;
  const metodosDisponibles = metodosDeCuenta(cuentaSel);

  const montoNumerico = Number(String(montoVes).replace(",", "."));
  const tasaNumerica = Number(tasaVigente?.tasa ?? 0);
  const estimadoUsd = String(montoVes).trim() && Number.isFinite(montoNumerico) && montoNumerico > 0 && tasaNumerica > 0
    ? (montoNumerico / tasaNumerica).toFixed(2)
    : null;

  const handleCuentaChange = (event) => {
    const nextId = event.target.value;
    const nextCuenta = cuentas.find((c) => String(c.id) === nextId) ?? null;
    const permitidos = metodosDeCuenta(nextCuenta);
    if (permitidos.length > 0 && !permitidos.includes(metodo)) {
      setValue("metodo", permitidos[0]);
    }
  };

  const fechaInvalida = !fechaPago || fechaPago === INVALID_DATE;
  const invalido = !cuentaSel || !metodosDisponibles.includes(metodo) || !bancoOrigen || String(referencia).trim().length < 6 || !String(montoVes).trim() || fechaInvalida;

  const onValid = async (values) => {
    if (invalido) return;
    clearErrors();

    const res = await reportarPago({
      cuenta_bancaria_id: Number(values.cuenta_bancaria_id),
      metodo: values.metodo,
      banco_origen_codigo: values.banco_origen_codigo || null,
      referencia: String(values.referencia).trim(),
      monto_ves: String(values.monto_ves).trim().replace(",", "."),
      fecha_pago: values.fecha_pago,
      telefono_origen: values.telefono_origen.trim() || null,
      cedula_titular_origen: values.cedula_titular_origen.trim() || null,
      observacion_representante: values.observacion_representante.trim() || null,
      auto_aplicar_deudas: Boolean(values.auto_aplicar_deudas),
      comprobante: values.comprobante,
      setError,
    });

    if (!res.error) {
      onReported?.(res.data?.data ?? null);
      onClose();
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={handleSubmit(onValid)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      >
        <Stack spacing={2} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          {cuentas.length === 0 ? (
            <Alert severity="warning">
              No hay cuentas bancarias activas configuradas para recibir reportes.
            </Alert>
          ) : (
            <>
              <InputHook
                name="cuenta_bancaria_id"
                select
                label="Cuenta bancaria destino"
                size="small"
                fullWidth
                required
                disabled={isSaving}
                onChange={handleCuentaChange}
              >
                {cuentas.map((c) => (
                  <MenuItem key={c.id} value={String(c.id)}>
                    {c.banco_codigo} · {c.banco_nombre}
                  </MenuItem>
                ))}
              </InputHook>

              <Box sx={GRID_2_SX}>
                <InputHook
                  name="metodo"
                  select
                  label="Método de pago"
                  size="small"
                  fullWidth
                  required
                  disabled={isSaving || metodosDisponibles.length === 0}
                  value={metodosDisponibles.includes(metodo) ? metodo : ""}
                >
                  {metodosDisponibles.map((m) => (
                    <MenuItem key={m} value={m}>
                      {METODO_PAGO_LABELS[m] ?? m}
                    </MenuItem>
                  ))}
                </InputHook>

                <InputHook
                  name="banco_origen_codigo"
                  select
                  label="Banco de origen"
                  size="small"
                  fullWidth
                  required
                  disabled={isSaving}
                  rules={{ required: "Selecciona el banco de origen." }}
                >
                  {bancosVe.map((b) => (
                    <MenuItem key={b.codigo} value={b.codigo}>
                      {b.codigo} · {b.nombre}
                    </MenuItem>
                  ))}
                </InputHook>
              </Box>

              <InputHook
                name="referencia"
                label="Referencia"
                size="small"
                required
                disabled={isSaving}
                rules={{
                  validate: (v) => String(v ?? "").trim().length >= 6 || "Ingresa al menos 6 dígitos.",
                }}
                helperText="Ingresa la referencia completa o al menos los últimos 6 dígitos."
              />

              <Box sx={GRID_2_SX}>
                <InputHook
                  name="monto_ves"
                  label="Monto pagado (Bs.)"
                  size="small"
                  required
                  disabled={isSaving}
                  rules={{ required: "Ingresa el monto pagado." }}
                  slotProps={{ htmlInput: { inputMode: "decimal" } }}
                  helperText={
                    estimadoUsd
                      ? `Equivalente estimado hoy: ≈ $${estimadoUsd} (tasa BCV ${formatTasa(tasaVigente.tasa)}). El monto final se calcula con la tasa BCV de la fecha del pago.`
                      : undefined
                  }
                />

                <DateHook
                  name="fecha_pago"
                  label="Fecha del pago"
                  size="small"
                  fullWidth
                  required
                  disableFuture
                  maxDate={todayIsoDate()}
                  disabled={isSaving}
                  rules={{ required: "Selecciona la fecha del pago." }}
                />
              </Box>

              <Box sx={GRID_2_SX}>
                <InputHook
                  name="telefono_origen"
                  label="Teléfono de origen (opcional)"
                  size="small"
                  disabled={isSaving}
                />
                <InputHook
                  name="cedula_titular_origen"
                  label="Cédula / RIF del titular (opcional)"
                  size="small"
                  disabled={isSaving}
                />
              </Box>

              <InputHook
                name="observacion_representante"
                label="Observación (opcional)"
                size="small"
                multiline
                minRows={2}
                disabled={isSaving}
              />

              <Controller
                name="comprobante"
                control={control}
                render={({ field }) => (
                  <Stack spacing={0.75}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
                      <Button component="label" variant="outlined" size="small" startIcon={<UploadFileOutlinedIcon />} disabled={isSaving}>
                        {field.value ? field.value.name : "Adjuntar comprobante (opcional)"}
                        <input
                          hidden
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          aria-label="Comprobante de pago"
                          onChange={(e) => {
                            const file = e.target.files?.[0] ?? null;
                            clearErrors("comprobante");
                            if (file && file.size > MAX_COMPROBANTE_BYTES) {
                              field.onChange(null);
                              setError("comprobante", { message: "El comprobante no puede superar 5 MB." });
                              e.target.value = "";
                              return;
                            }
                            field.onChange(file);
                          }}
                        />
                      </Button>
                      {field.value && (
                        <Button size="small" color="inherit" disabled={isSaving} onClick={() => { field.onChange(null); clearErrors("comprobante"); }}>
                          Quitar
                        </Button>
                      )}
                    </Stack>
                    <Typography variant="caption" color={errors.comprobante ? "error" : "textSecondary"}>
                      {errors.comprobante?.message || "Formatos admitidos: JPG, PNG, WebP o PDF (máx. 5 MB)."}
                    </Typography>
                  </Stack>
                )}
              />

              <Box sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface" }}>
                <Controller
                  name="auto_aplicar_deudas"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(field.value)}
                          disabled={isSaving}
                          onChange={(e) => field.onChange(e.target.checked)}
                        />
                      }
                      label="Aplicar automáticamente a mis deudas abiertas al verificarse"
                    />
                  )}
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
    </FormProvider>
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
