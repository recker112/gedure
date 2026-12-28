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
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";

/**
 * Module
 */
import { useAbonarDeudaMutation } from "../finanzasApi";
import { MONEDA_LABELS, formatMonto } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function montoSugerido(deuda, monedaRecibida) {
  if (monedaRecibida === deuda.moneda) return deuda.saldo_pendiente ?? "";
  if (deuda.moneda === "USD" && monedaRecibida === "VES" && deuda.equivalente_ves) {
    return deuda.equivalente_ves;
  }
  return "";
}

/**
 * Formulario inline para registrar abonos de taquilla o desde el monedero.
 */
export default function DeudaAbonoForm({ deuda, onDone, onCancel }) {
  const [abonarDeuda, { isLoading: isSaving }] = useAbonarDeudaMutation();

  const methods = useForm({
    defaultValues: {
      origen: "taquilla",
      moneda_recibida: deuda.moneda,
      monto: deuda.saldo_pendiente ?? "",
      tasa_bcv: "",
      referencia: "",
      observacion: "",
    },
  });

  const origen = useWatch({ control: methods.control, name: "origen" });
  const monedaRecibida = useWatch({ control: methods.control, name: "moneda_recibida" });
  const monto = useWatch({ control: methods.control, name: "monto" }) ?? "";

  const esMonedero = origen === "monedero";
  const monedaEfectiva = esMonedero ? "USD" : monedaRecibida;
  const requiereConversion = monedaEfectiva !== deuda.moneda;

  const handleOrigenChange = (event) => {
    const nextOrigen = event.target.value;
    if (nextOrigen === "monedero") {
      methods.setValue("moneda_recibida", "USD");
      methods.setValue("monto", deuda.moneda === "USD" ? deuda.saldo_pendiente ?? "" : "");
      methods.setValue("referencia", "");
    } else {
      methods.setValue("moneda_recibida", deuda.moneda);
      methods.setValue("monto", deuda.saldo_pendiente ?? "");
    }
  };

  const handleMonedaChange = (event) => {
    methods.setValue("monto", montoSugerido(deuda, event.target.value));
  };

  const onValid = async (values) => {
    methods.clearErrors();
    const body = {
      origen: values.origen,
      moneda_recibida: esMonedero ? "USD" : values.moneda_recibida,
      monto: String(values.monto).trim(),
      tasa_bcv: requiereConversion && values.tasa_bcv.trim() ? values.tasa_bcv.trim() : null,
      referencia: !esMonedero && values.referencia.trim() ? values.referencia.trim() : null,
      observacion: values.observacion.trim() || null,
    };

    const res = await abonarDeuda({ id: deuda.id, body, setError: methods.setError });
    if (!res.error) onDone?.();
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
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Stack spacing={2}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Registrar abono
          </Typography>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="origen"
              select
              label="Origen del pago"
              size="small"
              fullWidth
              onChange={handleOrigenChange}
            >
              <MenuItem value="taquilla">Taquilla (efectivo / pago recibido)</MenuItem>
              <MenuItem value="monedero">Monedero del representante</MenuItem>
            </InputHook>

            {!esMonedero ? (
              <InputHook
                name="moneda_recibida"
                select
                label="Moneda recibida"
                size="small"
                fullWidth
                onChange={handleMonedaChange}
              >
                {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
                ))}
              </InputHook>
            ) : (
              <Alert severity="info" sx={{ py: 0.25, alignItems: "center" }}>
                Saldo disponible: <strong>{formatMonto(deuda.monedero_saldo, "USD")}</strong>
              </Alert>
            )}
          </Box>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="monto"
              label={`Monto recibido (${monedaEfectiva})`}
              size="small"
              required
              rules={{ required: "Ingresa el monto." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />
            {requiereConversion && (
              <InputHook
                name="tasa_bcv"
                label="Tasa BCV (opcional)"
                size="small"
                placeholder="Vacío usa tasa BCV vigente"
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />
            )}
          </Box>

          <Box sx={GRID_2_SX}>
            {!esMonedero && (
              <InputHook
                name="referencia"
                label="Referencia (opcional)"
                size="small"
              />
            )}
            <InputHook
              name="observacion"
              label="Observación (opcional)"
              size="small"
            />
          </Box>

          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button size="small" onClick={onCancel} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" size="small" variant="contained" disabled={isSaving || !String(monto).trim()}>
              Confirmar abono
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}
