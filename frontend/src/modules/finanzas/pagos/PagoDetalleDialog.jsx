/**
 * React
 */
import { useState } from "react";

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
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDate, formatDateTime } from "../../../components/utils/dates";
import { downloadBlob, openBlobInNewTab } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

const TITLE_ID = "pago-detalle-panel-title";

/**
 * Module
 */
import {
  useAprobarPagoMutation,
  useDescargarComprobantePagoMutation,
  useGetPagoReportadoQuery,
  useRechazarPagoMutation,
} from "../finanzasApi";
import {
  ESTADO_PAGO_META,
  METODO_PAGO_LABELS,
  TIPO_VERIFICACION_LABELS,
  formatMonto,
  formatTasa,
} from "../finanzasLabels";

function PagoDetalleBody({ pago, candidatos, tasaSugerida, onClose }) {
  const can = useCanAccess();
  const canVerificar = can({ permission: "finanzas.pago.verificar" });
  const editable = canVerificar && ["pendiente", "en_revision"].includes(pago.estado);

  const [mostrarRechazo, setMostrarRechazo] = useState(false);

  const methods = useForm({
    defaultValues: {
      movimiento_bancario_id: candidatos[0] ? String(candidatos[0].id) : "",
      tasa_bcv: tasaSugerida?.tasa ?? "",
      auto_aplicar_deudas: Boolean(pago.auto_aplicar_deudas),
      observacion: "",
      motivo_rechazo: "",
    },
  });

  const {
    control,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = methods;

  const movId = useWatch({ control, name: "movimiento_bancario_id" });
  const motivoRechazo = useWatch({ control, name: "motivo_rechazo" }) ?? "";

  const [aprobar, { isLoading: isAprobando }] = useAprobarPagoMutation();
  const [rechazar, { isLoading: isRechazando }] = useRechazarPagoMutation();
  const [descargarComp, { isLoading: isAbriendo }] = useDescargarComprobantePagoMutation();

  const handleComprobante = async (download) => {
    const res = await descargarComp({ id: pago.id, download });
    if (res.data) {
      const nombre = pago.comprobante_nombre || `comprobante-${pago.id}`;
      if (download) downloadBlob(res.data, nombre);
      else openBlobInNewTab(res.data, nombre);
    }
  };

  const handleAprobar = async () => {
    clearErrors();
    const values = getValues();
    const body = {
      movimiento_bancario_id: values.movimiento_bancario_id ? Number(values.movimiento_bancario_id) : null,
      auto_aplicar_deudas: Boolean(values.auto_aplicar_deudas),
      tasa_bcv: String(values.tasa_bcv ?? "").trim() || null,
      observacion: String(values.observacion ?? "").trim() || null,
    };
    const res = await aprobar({ id: pago.id, body, setError });
    if (!res.error) onClose();
  };

  const handleRechazar = async () => {
    clearErrors();
    const res = await rechazar({
      id: pago.id,
      body: { motivo_rechazo: String(getValues("motivo_rechazo") ?? "").trim() },
      setError,
    });
    if (!res.error) onClose();
  };

  const meta = ESTADO_PAGO_META[pago.estado] ?? { label: pago.estado, color: "default" };

  return (
    <FormProvider {...methods}>
      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        <Stack spacing={2.25}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.75 }}>
            <Chip size="small" color={meta.color} variant="outlined" label={meta.label} />
            {pago.tipo_verificacion && (
              <Chip size="small" variant="outlined" label={`Verificación: ${TIPO_VERIFICACION_LABELS[pago.tipo_verificacion] ?? pago.tipo_verificacion}`} />
            )}
            <Chip size="small" variant="outlined" label={METODO_PAGO_LABELS[pago.metodo] ?? pago.metodo} />
          </Stack>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
            <Box>
              <Typography variant="caption" color="textSecondary">Representante</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{pago.representante?.name ?? "—"}</Typography>
              <Typography variant="caption" color="textSecondary">{pago.representante?.username ?? ""}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="textSecondary">Monto reportado</Typography>
              <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 700 }}>{formatMonto(pago.monto_ves, "VES")}</Typography>
              <Typography variant="caption" color="textSecondary">Fecha: {formatDate(pago.fecha_pago)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="textSecondary">Referencia</Typography>
              <Typography variant="body2" sx={{ fontFamily: "monospace" }}>{pago.referencia}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="textSecondary">Banco origen / destino</Typography>
              <Typography variant="body2">{pago.banco_origen_nombre ?? "No indicado"} → {pago.cuenta_bancaria?.banco_nombre ?? "—"}</Typography>
            </Box>
          </Box>

          {pago.observacion_representante && (
            <Typography variant="body2" color="textSecondary">Nota del representante: {pago.observacion_representante}</Typography>
          )}
          {pago.motivo_revision && <Alert severity="info">{pago.motivo_revision}</Alert>}
          {pago.motivo_rechazo && <Alert severity="error">Motivo de rechazo: {pago.motivo_rechazo}</Alert>}

          {pago.estado === "verificado" && (
            <Alert severity="success">
              Acreditado: <strong>{formatMonto(pago.monto_usd_acreditado, "USD")}</strong> ({formatTasa(pago.tasa_bcv)})
              {pago.verificado_at ? ` · ${formatDateTime(pago.verificado_at)}` : ""}.
            </Alert>
          )}

          {pago.tiene_comprobante && (
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
              <Button size="small" variant="outlined" startIcon={<OpenInNewIcon />} disabled={isAbriendo} onClick={() => handleComprobante(false)}>
                Ver comprobante
              </Button>
              <Button size="small" variant="text" startIcon={<DownloadOutlinedIcon />} disabled={isAbriendo} onClick={() => handleComprobante(true)}>
                Descargar
              </Button>
            </Stack>
          )}

          {editable && (
            <>
              <Divider />
              <Typography variant="subtitle2">Revisión manual</Typography>

              <Box>
                <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
                  Movimiento bancario a vincular
                </Typography>
                <Controller
                  name="movimiento_bancario_id"
                  control={control}
                  render={({ field }) => (
                    <RadioGroup value={field.value} onChange={(e) => field.onChange(e.target.value)}>
                      {candidatos.map((m) => (
                        <FormControlLabel
                          key={m.id}
                          value={String(m.id)}
                          control={<Radio size="small" />}
                          label={`${formatDate(m.fecha_movimiento)} · Ref. ${m.referencia}${m.referencia_secundaria ? ` (${m.referencia_secundaria})` : ""} · ${formatMonto(m.monto_ves, "VES")}`}
                        />
                      ))}
                      <FormControlLabel value="" control={<Radio size="small" />} label="Aprobar sin movimiento bancario (requiere observación)" />
                    </RadioGroup>
                  )}
                />
                {errors.movimiento_bancario_id && (
                  <Typography variant="caption" color="error">{errors.movimiento_bancario_id.message}</Typography>
                )}
              </Box>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
                <InputHook
                  name="tasa_bcv"
                  label="Tasa BCV (Bs. por USD)"
                  size="small"
                  helperText={tasaSugerida ? `Sugerida del ${formatDate(tasaSugerida.fecha_valor)}` : "Sin tasa para esta fecha"}
                />
                <Controller
                  name="auto_aplicar_deudas"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                      label="Auto-aplicar a deudas abiertas"
                    />
                  )}
                />
              </Box>

              <InputHook
                name="observacion"
                label={movId ? "Observación (opcional)" : "Observación (obligatoria sin movimiento)"}
                size="small"
                multiline
                minRows={2}
              />

              {mostrarRechazo && (
                <InputHook
                  name="motivo_rechazo"
                  label="Motivo de rechazo"
                  size="small"
                  required
                  multiline
                  minRows={2}
                />
              )}
            </>
          )}
        </Stack>
      </Box>
      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        <Button onClick={onClose} disabled={isAprobando || isRechazando}>Cerrar</Button>
        {editable && !mostrarRechazo && (
          <Button color="error" onClick={() => setMostrarRechazo(true)} disabled={isAprobando}>
            Rechazar
          </Button>
        )}
        {editable && mostrarRechazo && (
          <Button color="error" variant="contained" onClick={handleRechazar} disabled={isRechazando || motivoRechazo.trim().length < 3}>
            {isRechazando ? "Rechazando..." : "Confirmar rechazo"}
          </Button>
        )}
        {editable && (
          <Button variant="contained" onClick={handleAprobar} disabled={isAprobando || isRechazando}>
            {isAprobando ? "Aprobando..." : "Aprobar pago"}
          </Button>
        )}
      </Stack>
    </FormProvider>
  );
}

export default function PagoDetalleDialog({ open, openKey = 0, pagoId, onClose }) {
  const { data, isLoading, isError, refetch } = useGetPagoReportadoQuery(pagoId, {
    skip: !open || !pagoId,
  });

  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={600}>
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
          Detalle de pago #{pagoId ?? ""}
        </Typography>
        <IconButton onClick={onClose} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      {isLoading ? (
        <>
          <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
            <Skeleton variant="rounded" height={240} />
          </Box>
          <Divider />
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
          >
            <Button onClick={onClose}>Cerrar</Button>
          </Stack>
        </>
      ) : isError || !data?.pago ? (
        <>
          <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
            <LoadError title="No se pudo cargar el detalle del pago" onRetry={refetch} />
          </Box>
          <Divider />
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
          >
            <Button onClick={onClose}>Cerrar</Button>
          </Stack>
        </>
      ) : (
        <PagoDetalleBody
          key={`${openKey}-${data.pago.id}-${data.pago.estado}`}
          pago={data.pago}
          candidatos={data.candidatos}
          tasaSugerida={data.tasa_sugerida}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
