/**
 * React
 */
import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useRechazarSolicitudMutation } from "../api/preseleccionApi";

function RechazarSolicitudForm({ solicitud, onClose }) {
  const dispatch = useDispatch();
  const [rechazarSolicitud, { isLoading }] = useRechazarSolicitudMutation();
  const [domainError, setDomainError] = useState(null);

  const methods = useForm({
    defaultValues: {
      mensaje_representante: "",
      observaciones_internas: solicitud.observaciones_internas || "",
      enviar_correo: true,
    },
  });

  const { control, handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    try {
      await rechazarSolicitud({
        id: solicitud.id,
        mensaje_representante: values.mensaje_representante,
        observaciones_internas: values.observaciones_internas.trim() || null,
        enviar_correo: Boolean(values.enviar_correo),
      }).unwrap();
      notify.success("Solicitud rechazada.");
      onClose();
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
      if (!err?.data?.errors && err?.data?.msg) {
        setDomainError(err.data.msg);
      }
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>Rechazar solicitud · {solicitud.codigo}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {domainError && <Alert severity="error">{domainError}</Alert>}
            <InputHook
              name="mensaje_representante"
              label="Motivo o mensaje para el representante"
              multiline
              minRows={3}
              fullWidth
              rules={{ required: "Indica el mensaje que verá el representante." }}
            />
            <InputHook
              name="observaciones_internas"
              label="Notas internas (opcional)"
              multiline
              minRows={2}
              fullWidth
            />
            <Controller
              name="enviar_correo"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Notificar por correo electrónico"
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" color="inherit" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" color="error" disabled={isLoading}>
            {isLoading ? "Rechazando..." : "Rechazar solicitud"}
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}

export default function RechazarSolicitudDialog({ open, solicitud, formKey, onClose }) {
  return (
    <ResponsiveDialog open={open} onClose={onClose} variant="sheet" maxWidth="sm" fullWidth>
      {solicitud ? <RechazarSolicitudForm key={formKey} solicitud={solicitud} onClose={onClose} /> : null}
    </ResponsiveDialog>
  );
}
