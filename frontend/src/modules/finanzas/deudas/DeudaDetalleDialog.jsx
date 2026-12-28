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
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDate, formatDateTime } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

const TITLE_ID = "deuda-detalle-panel-title";

/**
 * Module
 */
import {
  useAnularDeudaMutation,
  useExonerarDeudaMutation,
  useGetDeudaQuery,
} from "../finanzasApi";
import {
  ESTADO_DEUDA_META,
  ORIGEN_ABONO_LABELS,
  TIPO_CONCEPTO_LABELS,
  formatMesCorrespondiente,
  formatMonto,
} from "../finanzasLabels";
import DeudaAbonoForm from "./DeudaAbonoForm";

const SUMMARY_GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" },
  gap: 1.5,
  p: 2,
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
};

function DeudaMotivoForm({ mode, isBusy, onSubmit, onCancel }) {
  const methods = useForm({ defaultValues: { motivo: "" } });
  const motivo = useWatch({ control: methods.control, name: "motivo" }) ?? "";

  const onValid = async (values) => {
    methods.clearErrors();
    await onSubmit(values.motivo.trim(), methods.setError);
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={methods.handleSubmit(onValid)}
        noValidate
        sx={{
          p: 2,
          border: 1,
          borderColor: mode === "anular" ? "error.main" : "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Stack spacing={1.5}>
          {mode === "anular" && (
            <Alert severity="warning">
              Si la deuda tiene abonos desde monedero, ese saldo se devolverá automáticamente al monedero.
              Los abonos de taquilla quedarán anulados sin devolución automática en efectivo.
            </Alert>
          )}
          <InputHook
            name="motivo"
            label={mode === "exonerar" ? "Motivo de exoneración" : "Motivo de anulación"}
            size="small"
            required
            helperText="Mínimo 3 caracteres."
            rules={{
              validate: (v) => String(v ?? "").trim().length >= 3 || "Mínimo 3 caracteres.",
            }}
          />
          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button size="small" onClick={onCancel} disabled={isBusy}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="small"
              variant="contained"
              color={mode === "anular" ? "error" : "primary"}
              disabled={isBusy || motivo.trim().length < 3}
            >
              {mode === "exonerar" ? "Confirmar exoneración" : "Confirmar anulación"}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}

/**
 * Diálogo de detalle de deuda con abonos, exoneración y anulación.
 */
function DeudaDetalleBody({ open, deudaId, onClose, exonerarDeuda, anularDeuda, isBusy }) {
  const can = useCanAccess();
  const canUpdate = can({ permission: "finanzas.deuda.update" });

  const { data: deuda, isLoading, isError } = useGetDeudaQuery(deudaId, {
    skip: !open || !deudaId,
  });

  const [actionMode, setActionMode] = useState(null);

  const esAbierta = deuda && (deuda.estado === "pendiente" || deuda.estado === "parcial");
  const estadoMeta = deuda ? (ESTADO_DEUDA_META[deuda.estado] ?? { label: deuda.estado, color: "default" }) : null;

  const openAction = (mode) => {
    setActionMode(mode);
  };

  const handleMotivoSubmit = async (motivo, setError) => {
    if (!deudaId) return;
    const body = { motivo };
    const res = actionMode === "exonerar"
      ? await exonerarDeuda({ id: deudaId, body, setError })
      : await anularDeuda({ id: deudaId, body, setError });

    if (!res.error) {
      setActionMode(null);
    }
  };

  return (
    <>
      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        {isLoading && (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={60} />
            <Skeleton variant="rounded" height={96} />
            <Skeleton variant="rounded" height={120} />
          </Stack>
        )}

        {isError && (
          <Alert severity="error">No se pudo cargar el detalle de la deuda.</Alert>
        )}

        {!isLoading && deuda && (
          <Stack spacing={2.5}>
            <Stack spacing={0.75}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.75 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                  {deuda.descripcion}
                </Typography>
                <Chip size="small" label={estadoMeta.label} color={estadoMeta.color} variant="outlined" />
                {deuda.vencida && <Chip size="small" label="Vencida" color="error" />}
              </Stack>

              <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                {TIPO_CONCEPTO_LABELS[deuda.tipo] ?? deuda.tipo}
                {deuda.mes_correspondiente ? ` · ${formatMesCorrespondiente(deuda.mes_correspondiente)}` : ""}
                {deuda.periodo?.nombre ? ` · ${deuda.periodo.nombre}` : ""}
              </Typography>

              <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                <strong>Estudiante:</strong>{" "}
                {deuda.estudiante ? `${deuda.estudiante.nombre} (${deuda.estudiante.cedula})` : "Cargo directo a representante"}
                {" · "}
                <strong>Responsable:</strong> {deuda.representante?.name ?? "—"}
              </Typography>

              <Typography variant="caption" color="textSecondary">
                Emisión: {formatDate(deuda.fecha_emision)} · Vencimiento: {formatDate(deuda.fecha_vencimiento)}
                {deuda.motivo_ajuste ? ` · Motivo ajuste: ${deuda.motivo_ajuste}` : ""}
              </Typography>
            </Stack>

            <Box sx={SUMMARY_GRID_SX}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="textSecondary">Monto neto</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {formatMonto(deuda.monto, deuda.moneda)}
                </Typography>
                {deuda.descuento_centavos > 0 && (
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    Desc: {formatMonto(deuda.descuento, deuda.moneda)}
                  </Typography>
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="textSecondary">Pagado</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, color: "success.main", fontVariantNumeric: "tabular-nums" }}>
                  {formatMonto(deuda.pagado, deuda.moneda)}
                </Typography>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="textSecondary">Saldo pendiente</Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                  {formatMonto(deuda.saldo_pendiente, deuda.moneda)}
                </Typography>
                {deuda.equivalente_ves && deuda.saldo_pendiente_centavos > 0 && (
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    ≈ {formatMonto(deuda.equivalente_ves, "VES")}
                  </Typography>
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="textSecondary">Monedero rep.</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {formatMonto(deuda.monedero_saldo, "USD")}
                </Typography>
              </Box>
            </Box>

            {canUpdate && esAbierta && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                <Button size="small" variant="contained" onClick={() => openAction("abonar")}>
                  Registrar abono
                </Button>
                <Button size="small" variant="outlined" onClick={() => openAction("exonerar")}>
                  Exonerar
                </Button>
                <Button size="small" variant="outlined" color="error" onClick={() => openAction("anular")}>
                  Anular
                </Button>
              </Stack>
            )}

            {actionMode === "abonar" && (
              <DeudaAbonoForm
                deuda={deuda}
                onDone={() => setActionMode(null)}
                onCancel={() => setActionMode(null)}
              />
            )}

            {(actionMode === "exonerar" || actionMode === "anular") && (
              <DeudaMotivoForm
                key={actionMode}
                mode={actionMode}
                isBusy={isBusy}
                onSubmit={handleMotivoSubmit}
                onCancel={() => setActionMode(null)}
              />
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                Historial de abonos ({deuda.abonos?.length ?? 0})
              </Typography>
              {!deuda.abonos?.length ? (
                <Typography variant="body2" color="textSecondary">
                  Aún no se han registrado abonos para esta deuda.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {deuda.abonos.map((abono) => (
                    <Box
                      key={abono.id}
                      sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface" }}
                    >
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {ORIGEN_ABONO_LABELS[abono.origen] ?? abono.origen}
                            </Typography>
                            {abono.anulado_at && <Chip size="small" label="Anulado" color="error" variant="outlined" />}
                          </Stack>
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                            {formatDateTime(abono.created_at)}
                            {abono.referencia ? ` · Ref: ${abono.referencia}` : ""}
                            {abono.registrado_por?.name ? ` · ${abono.registrado_por.name}` : ""}
                          </Typography>
                          {abono.observacion && (
                            <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                              {abono.observacion}
                            </Typography>
                          )}
                        </Box>
                        <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                            {formatMonto(abono.monto_deuda, deuda.moneda)}
                          </Typography>
                          {abono.tasa_bcv && (
                            <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                              Recibido: {formatMonto(abono.monto_recibido, abono.moneda_recibida)} @ {abono.tasa_bcv}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}
      </Box>
      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        <Button onClick={onClose} disabled={isBusy}>
          Cerrar
        </Button>
      </Stack>
    </>
  );
}

export default function DeudaDetalleDialog({ open, openKey = 0, deudaId, onClose }) {
  const [exonerarDeuda, { isLoading: isExonerando }] = useExonerarDeudaMutation();
  const [anularDeuda, { isLoading: isAnulando }] = useAnularDeudaMutation();
  const isBusy = isExonerando || isAnulando;

  return (
    <ResponsivePanel
      open={open}
      onClose={isBusy ? undefined : onClose}
      labelledBy={TITLE_ID}
      width={640}
    >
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
          Detalle de la deuda
        </Typography>
        <IconButton onClick={onClose} disabled={isBusy} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <DeudaDetalleBody
        key={openKey}
        open={open}
        deudaId={deudaId}
        onClose={onClose}
        exonerarDeuda={exonerarDeuda}
        anularDeuda={anularDeuda}
        isBusy={isBusy}
      />
    </ResponsivePanel>
  );
}
