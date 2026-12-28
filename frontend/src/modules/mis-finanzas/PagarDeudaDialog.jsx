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
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { formatMesCorrespondiente, formatMonto } from "../finanzas/finanzasLabels";
import { usePagarMiDeudaMutation } from "./misFinanzasApi";

function montoInicial(deuda, saldoMonederoCentavos) {
  if (!deuda || saldoMonederoCentavos <= 0) return "";
  if (deuda.moneda === "USD") {
    const sugerido = Math.min(deuda.saldo_pendiente_centavos ?? 0, saldoMonederoCentavos);
    return (sugerido / 100).toFixed(2);
  }
  return "";
}

/**
 * Diálogo para pagar total o parcialmente una deuda propia con saldo del monedero.
 */
function PagarDeudaFormBody({
  deuda,
  saldoMonedero,
  saldoMonederoCentavos,
  onClose,
  pagarMiDeuda,
  isSaving,
}) {
  const methods = useForm({
    defaultValues: {
      monto: montoInicial(deuda, saldoMonederoCentavos),
    },
  });

  const monto = useWatch({ control: methods.control, name: "monto" }) ?? "";
  const sinSaldo = saldoMonederoCentavos <= 0;

  const onValid = async (values) => {
    if (!deuda || sinSaldo || !String(values.monto).trim()) return;
    methods.clearErrors();

    const res = await pagarMiDeuda({
      id: deuda.id,
      body: { monto: String(values.monto).trim() },
      setError: methods.setError,
    });

    if (!res.error) onClose();
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle>Pagar con monedero</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {deuda && (
              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1.25,
                  bgcolor: "background.surface",
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                  {deuda.descripcion}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                  {deuda.estudiante?.nombre ? `${deuda.estudiante.nombre} · ` : ""}
                  {deuda.mes_correspondiente ? formatMesCorrespondiente(deuda.mes_correspondiente) : ""}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.75, fontVariantNumeric: "tabular-nums" }}>
                  Saldo pendiente: <strong>{formatMonto(deuda.saldo_pendiente, deuda.moneda)}</strong>
                  {deuda.equivalente_ves ? ` (≈ ${formatMonto(deuda.equivalente_ves, "VES")})` : ""}
                </Typography>
              </Box>
            )}

            <Alert severity={sinSaldo ? "warning" : "info"}>
              Saldo disponible en tu monedero: <strong>{formatMonto(saldoMonedero, "USD")}</strong>
              {sinSaldo ? ". Necesitas saldo disponible para realizar un pago desde aquí." : ""}
            </Alert>

            <InputHook
              name="monto"
              label="Monto a pagar (USD)"
              size="small"
              required
              disabled={sinSaldo || isSaving}
              rules={{ required: "Ingresa el monto a pagar." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
              helperText={
                deuda?.moneda === "VES"
                  ? "Se convertirá automáticamente usando la tasa oficial BCV vigente."
                  : "Puedes abonar el total o una parte de la deuda."
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSaving || sinSaldo || !String(monto).trim()}
          >
            Confirmar pago
          </Button>
        </DialogActions>
      </Box>
    </FormProvider>
  );
}

export default function PagarDeudaDialog({
  open,
  openKey = 0,
  deuda,
  saldoMonedero,
  saldoMonederoCentavos = 0,
  onClose,
}) {
  const [pagarMiDeuda, { isLoading: isSaving }] = usePagarMiDeudaMutation();

  return (
    <ResponsiveDialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <PagarDeudaFormBody
        key={openKey}
        deuda={deuda}
        saldoMonedero={saldoMonedero}
        saldoMonederoCentavos={saldoMonederoCentavos}
        onClose={onClose}
        pagarMiDeuda={pagarMiDeuda}
        isSaving={isSaving}
      />
    </ResponsiveDialog>
  );
}
