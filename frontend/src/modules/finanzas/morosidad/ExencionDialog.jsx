/**
 * React Hook Form
 */
import { FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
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
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { todayIsoDate } from "../../../components/utils/dates";
import { INVALID_DATE } from "../../../components/utils/dayjs";

/**
 * Module
 */
import { useStoreExencionMutation } from "../finanzasApi";

/**
 * Diálogo para otorgar una exención temporal de retención por morosidad.
 */
function ExencionFormBody({ estudiante, onClose, storeExencion, isSaving }) {
  const methods = useForm({
    defaultValues: {
      hasta_fecha: "",
      motivo: "",
    },
  });

  const hastaFecha = useWatch({ control: methods.control, name: "hasta_fecha" }) ?? "";
  const motivo = useWatch({ control: methods.control, name: "motivo" }) ?? "";

  const fechaInvalida = hastaFecha === INVALID_DATE;
  const invalido = !estudiante || motivo.trim().length < 3 || fechaInvalida;

  const onValid = async (values) => {
    if (!estudiante || values.motivo.trim().length < 3 || values.hasta_fecha === INVALID_DATE) return;
    methods.clearErrors();

    const res = await storeExencion({
      body: {
        estudiante_id: estudiante.estudiante_id,
        hasta_fecha: values.hasta_fecha || null,
        motivo: values.motivo.trim(),
      },
      setError: methods.setError,
    });

    if (!res.error) onClose();
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle>Otorgar exención de morosidad</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {estudiante && (
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {estudiante.nombre}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {estudiante.cedula}
                  {estudiante.seccion ? ` · ${estudiante.seccion}` : ""}
                </Typography>
              </Box>
            )}

            <DateHook
              name="hasta_fecha"
              label="Vigente hasta (opcional)"
              size="small"
              fullWidth
              minDate={todayIsoDate()}
              helperText="Déjalo vacío para una exención sin fecha límite."
            />

            <InputHook
              name="motivo"
              label="Motivo o convenio de pago"
              size="small"
              required
              multiline
              minRows={2}
              helperText="Mínimo 3 caracteres."
              rules={{
                validate: (v) => String(v ?? "").trim().length >= 3 || "Mínimo 3 caracteres.",
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving || invalido}>
            Guardar exención
          </Button>
        </DialogActions>
      </Box>
    </FormProvider>
  );
}

export default function ExencionDialog({ open, openKey = 0, estudiante, onClose }) {
  const [storeExencion, { isLoading: isSaving }] = useStoreExencionMutation();

  return (
    <ResponsiveDialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <ExencionFormBody
        key={openKey}
        estudiante={estudiante}
        onClose={onClose}
        storeExencion={storeExencion}
        isSaving={isSaving}
      />
    </ResponsiveDialog>
  );
}
