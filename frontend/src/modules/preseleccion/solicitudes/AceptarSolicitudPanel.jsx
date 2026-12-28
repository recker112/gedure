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
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useAceptarSolicitudMutation } from "../api/preseleccionApi";

const TITLE_ID = "aceptar-solicitud-titulo";

function AceptarSolicitudForm({ solicitud, onClose }) {
  const dispatch = useDispatch();
  const [aceptarSolicitud, { isLoading }] = useAceptarSolicitudMutation();
  const [domainError, setDomainError] = useState(null);

  const repExistente = solicitud.coincidencias?.representante_existente;
  const cupoLleno = solicitud.cupo_info?.disponible === 0;
  const secciones = solicitud.secciones_disponibles ?? [];

  const methods = useForm({
    defaultValues: {
      aspirante_cedula: solicitud.aspirante_cedula || "",
      seccion_id: "",
      enviar_activacion: !repExistente,
      forzar_cupo: false,
      mensaje_representante: "",
      observaciones_internas: solicitud.observaciones_internas || "",
    },
  });

  const { control, handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    try {
      await aceptarSolicitud({
        id: solicitud.id,
        aspirante_cedula: values.aspirante_cedula,
        seccion_id: values.seccion_id ? Number(values.seccion_id) : null,
        enviar_activacion: Boolean(values.enviar_activacion),
        forzar_cupo: Boolean(values.forzar_cupo),
        mensaje_representante: values.mensaje_representante.trim() || null,
        observaciones_internas: values.observaciones_internas.trim() || null,
      }).unwrap();
      notify.success("Solicitud aceptada correctamente.");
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
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{
            px: 3,
            py: 2,
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography id={TITLE_ID} variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Aceptar solicitud
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {solicitud.codigo} · {solicitud.aspirante_nombre_completo}
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Cerrar panel" size="small">
            <CloseIcon />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: "auto", p: 3, bgcolor: "background.default" }}>
          <Stack spacing={2.25}>
            {domainError && <Alert severity="error">{domainError}</Alert>}

            <Alert severity={repExistente ? "info" : "success"}>
              {repExistente
                ? `Se reutilizará la cuenta existente ${repExistente.username} (${repExistente.name}) y se vinculará al estudiante como principal.`
                : `Se creará la cuenta de representante para ${solicitud.representante_nombre} (${solicitud.representante_cedula}) y se creará el estudiante vinculado.`}
            </Alert>

            {cupoLleno && (
              <Alert severity="warning">
                El grado alcanzó su límite de cupos ({solicitud.cupo_info.aceptadas} / {solicitud.cupo_info.cupos}). Activa la autorización inferior si deseas aceptarla igualmente.
              </Alert>
            )}

            <InputHook
              name="aspirante_cedula"
              label="Cédula o cédula escolar del aspirante"
              fullWidth
              helperText="Obligatoria para crear el registro del estudiante."
              rules={{ required: "Debes indicar la cédula del aspirante." }}
            />

            <InputHook
              select
              name="seccion_id"
              label="Inscribir en sección (opcional)"
              fullWidth
              helperText="Si lo dejas vacío, podrás inscribir al estudiante más adelante desde Académico."
            >
              <MenuItem value="">Sin inscribir todavía</MenuItem>
              {secciones.map((seccion) => (
                <MenuItem key={seccion.id} value={String(seccion.id)}>
                  {`Sección ${seccion.letra}${seccion.codigo ? ` (${seccion.codigo})` : ""} · ${seccion.inscripciones_activas_count}${seccion.capacidad ? `/${seccion.capacidad}` : ""} inscritos`}
                </MenuItem>
              ))}
            </InputHook>

            {!repExistente && (
              <Controller
                name="enviar_activacion"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Enviar enlace de activación por correo"
                  />
                )}
              />
            )}

            {cupoLleno && (
              <Controller
                name="forzar_cupo"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch color="warning" checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Forzar aceptación por encima del cupo"
                  />
                )}
              />
            )}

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
          </Stack>
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 3,
            py: 1.75,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <Button type="button" color="inherit" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? "Aceptando..." : "Confirmar aceptación"}
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function AceptarSolicitudPanel({ open, solicitud, formKey, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={520}>
      {solicitud ? (
        <AceptarSolicitudForm key={formKey} solicitud={solicitud} onClose={onClose} />
      ) : null}
    </ResponsivePanel>
  );
}
