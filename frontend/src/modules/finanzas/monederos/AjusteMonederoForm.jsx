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
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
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
import { useAjustarMonederoMutation } from "../finanzasApi";
import { MONEDA_LABELS } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

/**
 * Formulario inline para registrar créditos o débitos manuales sobre un monedero.
 */
export default function AjusteMonederoForm({ userId, onDone, onCancel }) {
  const [ajustarMonedero, { isLoading: isSaving }] = useAjustarMonederoMutation();

  const methods = useForm({
    defaultValues: {
      direccion: "credito",
      moneda_recibida: "USD",
      monto: "",
      tasa_bcv: "",
      descripcion: "",
      referencia: "",
      auto_aplicar_deudas: true,
    },
  });

  const direccion = useWatch({ control: methods.control, name: "direccion" });
  const monedaRecibida = useWatch({ control: methods.control, name: "moneda_recibida" });
  const monto = useWatch({ control: methods.control, name: "monto" }) ?? "";
  const descripcion = useWatch({ control: methods.control, name: "descripcion" }) ?? "";

  const esCredito = direccion === "credito";
  const esVes = esCredito && monedaRecibida === "VES";

  const handleDireccionChange = (event) => {
    const nextDir = event.target.value;
    if (nextDir === "debito") {
      methods.setValue("moneda_recibida", "USD");
      methods.setValue("tasa_bcv", "");
      methods.setValue("auto_aplicar_deudas", false);
    } else {
      methods.setValue("auto_aplicar_deudas", true);
    }
  };

  const mapSetError = (field, err) => {
    methods.setError(field === "monto_recibido" ? "monto" : field, err);
  };

  const onValid = async (values) => {
    if (!userId) return;
    methods.clearErrors();

    const body = {
      direccion: values.direccion,
      moneda_recibida: esCredito ? values.moneda_recibida : "USD",
      ...(esVes
        ? {
            monto_recibido: String(values.monto).trim(),
            tasa_bcv: values.tasa_bcv.trim() || null,
          }
        : {
            monto: String(values.monto).trim(),
          }),
      descripcion: values.descripcion.trim(),
      referencia: values.referencia.trim() || null,
      ...(esCredito ? { auto_aplicar_deudas: Boolean(values.auto_aplicar_deudas) } : {}),
    };

    const res = await ajustarMonedero({ userId, body, setError: mapSetError });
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
            Ajuste manual de monedero
          </Typography>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="direccion"
              select
              label="Tipo de ajuste"
              size="small"
              fullWidth
              onChange={handleDireccionChange}
            >
              <MenuItem value="credito">Crédito / Recarga</MenuItem>
              <MenuItem value="debito">Débito / Descuento</MenuItem>
            </InputHook>

            {esCredito ? (
              <InputHook name="moneda_recibida" select label="Moneda recibida" size="small" fullWidth>
                {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
                ))}
              </InputHook>
            ) : (
              <Alert severity="info" sx={{ py: 0.25, alignItems: "center" }}>
                Los débitos manuales se expresan únicamente en USD.
              </Alert>
            )}
          </Box>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="monto"
              label={esVes ? "Monto recibido (Bs.)" : "Monto (USD)"}
              size="small"
              required
              rules={{ required: "Ingresa el monto." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />

            {esVes && (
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
            <InputHook
              name="descripcion"
              label="Descripción"
              size="small"
              required
              rules={{ required: "Ingresa la descripción." }}
            />
            <InputHook
              name="referencia"
              label="Referencia (opcional)"
              size="small"
            />
          </Box>

          {esCredito && (
            <Controller
              name="auto_aplicar_deudas"
              control={methods.control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label="Auto-aplicar a deudas pendientes del representante"
                />
              )}
            />
          )}

          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button size="small" onClick={onCancel} disabled={isSaving}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="small"
              variant="contained"
              disabled={isSaving || !String(monto).trim() || !String(descripcion).trim()}
            >
              Registrar ajuste
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}
