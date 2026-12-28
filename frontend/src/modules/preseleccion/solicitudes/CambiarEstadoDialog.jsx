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
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useCambiarEstadoSolicitudMutation } from "../api/preseleccionApi";

const TRANSICION_OPTIONS = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_revision", label: "En revisión" },
  { value: "lista_espera", label: "Lista de espera" },
  { value: "cancelada", label: "Cancelada" },
];

function CambiarEstadoForm({ solicitud, onClose }) {
  const dispatch = useDispatch();
  const [cambiarEstado, { isLoading }] = useCambiarEstadoSolicitudMutation();
  const [domainError, setDomainError] = useState(null);

  const initialEstado = TRANSICION_OPTIONS.some((o) => o.value === solicitud.estado)
    ? solicitud.estado
    : "en_revision";

  const methods = useForm({
    defaultValues: {
      estado: initialEstado,
      mensaje_representante: solicitud.mensaje_representante || "",
      observaciones_internas: solicitud.observaciones_internas || "",
      enviar_correo: false,
    },
  });

  const { control, handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    try {
      await cambiarEstado({
        id: solicitud.id,
        estado: values.estado,
        mensaje_representante: values.mensaje_representante.trim() || null,
        observaciones_internas: values.observaciones_internas.trim() || null,
        enviar_correo: Boolean(values.enviar_correo),
      }).unwrap();
      notify.success("Estado de la solicitud actualizado.");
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
        <DialogTitle>Cambiar estado · {solicitud.codigo}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {domainError && <Alert severity="error">{domainError}</Alert>}
            <InputHook
              select
              name="estado"
              label="Nuevo estado"
              fullWidth
              rules={{ required: "Selecciona un estado." }}
            >
              {TRANSICION_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </InputHook>
            <InputHook
              name="mensaje_representante"
              label="Mensaje al representante (opcional)"
              multiline
              minRows={2}
              fullWidth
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
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? "Guardando..." : "Actualizar estado"}
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}

export default function CambiarEstadoDialog({ open, solicitud, formKey, onClose }) {
  return (
    <ResponsiveDialog open={open} onClose={onClose} variant="sheet" maxWidth="xs" fullWidth>
      {solicitud ? <CambiarEstadoForm key={formKey} solicitud={solicitud} onClose={onClose} /> : null}
    </ResponsiveDialog>
  );
}
