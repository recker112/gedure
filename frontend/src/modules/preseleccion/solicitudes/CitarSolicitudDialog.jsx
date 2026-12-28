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
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { todayIsoDate } from "../../../components/utils/dates";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useCitarSolicitudMutation } from "../api/preseleccionApi";

function toDefaultDateAndTime(iso) {
  if (!iso) return { fecha: todayIsoDate(), hora: "09:00" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { fecha: todayIsoDate(), hora: "09:00" };
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return { fecha: `${y}-${m}-${day}`, hora: `${hh}:${mm}` };
}

function CitarSolicitudForm({ solicitud, onClose }) {
  const dispatch = useDispatch();
  const [citarSolicitud, { isLoading }] = useCitarSolicitudMutation();
  const [domainError, setDomainError] = useState(null);
  const initial = toDefaultDateAndTime(solicitud.cita_at);

  const methods = useForm({
    defaultValues: {
      cita_fecha: initial.fecha,
      cita_hora: initial.hora,
      cita_lugar: solicitud.cita_lugar || "",
      cita_notas: solicitud.cita_notas || "",
      mensaje_representante: solicitud.mensaje_representante || "",
      enviar_correo: true,
    },
  });

  const { control, handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    const parsed = new Date(`${values.cita_fecha}T${values.cita_hora || "09:00"}:00`);
    const citaAt = Number.isNaN(parsed.getTime())
      ? `${values.cita_fecha}T${values.cita_hora || "09:00"}:00`
      : parsed.toISOString();

    try {
      await citarSolicitud({
        id: solicitud.id,
        cita_at: citaAt,
        cita_lugar: values.cita_lugar,
        cita_notas: values.cita_notas.trim() || null,
        mensaje_representante: values.mensaje_representante.trim() || null,
        enviar_correo: Boolean(values.enviar_correo),
      }).unwrap();
      notify.success("Cita de entrevista registrada.");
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
        <DialogTitle>Citar a entrevista · {solicitud.codigo}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {domainError && <Alert severity="error">{domainError}</Alert>}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 7 }}>
                <DateHook
                  name="cita_fecha"
                  label="Fecha de entrevista"
                  fullWidth
                  rules={{ required: "Indica la fecha de la cita." }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <InputHook
                  name="cita_hora"
                  label="Hora"
                  type="time"
                  fullWidth
                  rules={{ required: "Indica la hora." }}
                />
              </Grid>
            </Grid>
            <InputHook
              name="cita_lugar"
              label="Lugar de la entrevista"
              placeholder="Ej. Dirección del plantel"
              fullWidth
              rules={{ required: "Indica el lugar de la entrevista." }}
            />
            <InputHook
              name="cita_notas"
              label="Indicaciones y recaudos (opcional)"
              multiline
              minRows={2}
              fullWidth
            />
            <InputHook
              name="mensaje_representante"
              label="Mensaje al representante (opcional)"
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
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? "Guardando..." : "Guardar cita"}
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}

export default function CitarSolicitudDialog({ open, solicitud, formKey, onClose }) {
  return (
    <ResponsiveDialog open={open} onClose={onClose} variant="sheet" maxWidth="sm" fullWidth>
      {solicitud ? <CitarSolicitudForm key={formKey} solicitud={solicitud} onClose={onClose} /> : null}
    </ResponsiveDialog>
  );
}
