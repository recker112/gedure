/**
 * React
 */
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useUpdateSolicitudMutation } from "../api/preseleccionApi";
import {
  NACIONALIDAD_OPTIONS,
  PARENTESCO_OPTIONS,
  SEXO_OPTIONS,
} from "../preseleccionLabels";

/**
 * Edición rápida de datos de una solicitud antes de resolverla.
 */
export default function SolicitudEditForm({ solicitud, grados = [], onCancel, onSaved }) {
  const dispatch = useDispatch();
  const [updateSolicitud, { isLoading }] = useUpdateSolicitudMutation();
  const [domainError, setDomainError] = useState(null);

  const methods = useForm({
    defaultValues: {
      grado_id: solicitud.grado_id ? String(solicitud.grado_id) : "",
      aspirante_nacionalidad: solicitud.aspirante_nacionalidad || "V",
      aspirante_cedula: solicitud.aspirante_cedula || "",
      aspirante_nombres: solicitud.aspirante_nombres || "",
      aspirante_apellidos: solicitud.aspirante_apellidos || "",
      aspirante_fecha_nacimiento: solicitud.aspirante_fecha_nacimiento || "",
      aspirante_sexo: solicitud.aspirante_sexo || "",
      aspirante_direccion: solicitud.aspirante_direccion || "",
      plantel_procedencia: solicitud.plantel_procedencia || "",
      representante_cedula: solicitud.representante_cedula || "",
      representante_nombre: solicitud.representante_nombre || "",
      representante_email: solicitud.representante_email || "",
      representante_telefono: solicitud.representante_telefono || "",
      parentesco: solicitud.parentesco || "",
      observaciones_internas: solicitud.observaciones_internas || "",
    },
  });

  const { handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    const payload = {
      id: solicitud.id,
      grado_id: Number(values.grado_id),
      aspirante_nacionalidad: values.aspirante_nacionalidad,
      aspirante_cedula: values.aspirante_cedula.trim() || null,
      aspirante_nombres: values.aspirante_nombres,
      aspirante_apellidos: values.aspirante_apellidos,
      aspirante_fecha_nacimiento: values.aspirante_fecha_nacimiento,
      aspirante_sexo: values.aspirante_sexo,
      aspirante_direccion: values.aspirante_direccion.trim() || null,
      plantel_procedencia: values.plantel_procedencia.trim() || null,
      representante_cedula: values.representante_cedula,
      representante_nombre: values.representante_nombre,
      representante_email: values.representante_email,
      representante_telefono: values.representante_telefono,
      parentesco: values.parentesco,
      observaciones_internas: values.observaciones_internas.trim() || null,
    };

    try {
      await updateSolicitud(payload).unwrap();
      notify.success("Solicitud actualizada.");
      onSaved();
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
      if (!err?.data?.errors && err?.data?.msg) {
        setDomainError(err.data.msg);
      }
    }
  };

  return (
    <Box
      sx={{
        p: 2.5,
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
      }}
    >
      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
        Editar datos de la solicitud
      </Typography>
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2}>
            {domainError && <Alert severity="error">{domainError}</Alert>}

            {grados.length > 0 && (
              <InputHook select name="grado_id" label="Grado o año" fullWidth rules={{ required: "Obligatorio." }}>
                {grados.map((grado) => (
                  <MenuItem key={grado.grado_id} value={String(grado.grado_id)}>
                    {grado.plan_nombre ? `${grado.grado_nombre} · ${grado.plan_nombre}` : grado.grado_nombre}
                  </MenuItem>
                ))}
              </InputHook>
            )}

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputHook select name="aspirante_nacionalidad" label="Nac." fullWidth rules={{ required: "Obligatorio." }}>
                  {NACIONALIDAD_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </InputHook>
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <InputHook name="aspirante_cedula" label="Cédula del aspirante" fullWidth />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputHook name="aspirante_nombres" label="Nombres" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputHook name="aspirante_apellidos" label="Apellidos" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateHook name="aspirante_fecha_nacimiento" label="Fecha de nacimiento" disableFuture fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputHook select name="aspirante_sexo" label="Sexo" fullWidth rules={{ required: "Obligatorio." }}>
                  {SEXO_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </InputHook>
              </Grid>
              <Grid size={12}>
                <InputHook name="aspirante_direccion" label="Dirección del aspirante" fullWidth />
              </Grid>
              <Grid size={12}>
                <InputHook name="plantel_procedencia" label="Plantel de procedencia" fullWidth />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <InputHook name="representante_cedula" label="Cédula representante" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 7 }}>
                <InputHook name="representante_nombre" label="Nombre representante" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputHook name="representante_email" label="Correo" type="email" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputHook name="representante_telefono" label="Teléfono" fullWidth rules={{ required: "Obligatorio." }} />
              </Grid>
              <Grid size={12}>
                <InputHook select name="parentesco" label="Parentesco" fullWidth rules={{ required: "Obligatorio." }}>
                  {PARENTESCO_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </InputHook>
              </Grid>
              <Grid size={12}>
                <InputHook name="observaciones_internas" label="Notas internas" multiline minRows={2} fullWidth />
              </Grid>
            </Grid>

            <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
              <Button type="button" color="inherit" onClick={onCancel} disabled={isLoading}>
                Cancelar
              </Button>
              <Button type="submit" variant="contained" disabled={isLoading}>
                {isLoading ? "Guardando..." : "Guardar cambios"}
              </Button>
            </Stack>
          </Stack>
        </form>
      </FormProvider>
    </Box>
  );
}
