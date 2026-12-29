/**
 * React
 */
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Store & Module
 */
import { backendText, handleQueryError } from "../../../store/services/ReduxDefault";
import { useCreateSolicitudPublicaMutation } from "../api/preseleccionApi";
import AspiranteFieldsSection from "./AspiranteFieldsSection";
import RepresentanteFieldsSection from "./RepresentanteFieldsSection";
import SolicitudConfirmacion from "./SolicitudConfirmacion";

const DEFAULT_VALUES = {
  grado_id: "",
  aspirante_nacionalidad: "V",
  aspirante_cedula: "",
  aspirante_nombres: "",
  aspirante_apellidos: "",
  aspirante_fecha_nacimiento: "",
  aspirante_sexo: "",
  aspirante_estado_nacimiento: "",
  aspirante_lugar_nacimiento: "",
  aspirante_direccion: "",
  aspirante_lateralidad: "",
  aspirante_sector: "",
  aspirante_tipo_vivienda: "",
  aspirante_zona: "",
  aspirante_condicion_vivienda: "",
  plantel_procedencia: "",
  ultimo_grado_cursado: "",
  observaciones_postulante: "",
  representante_cedula: "",
  representante_nombre: "",
  representante_email: "",
  representante_telefono: "",
  representante_sexo: "",
  representante_direccion: "",
  parentesco: "",
  website: "",
};

const cleanPayload = (values) => {
  const payload = {};
  for (const [key, val] of Object.entries(values)) {
    if (key === "grado_id") {
      payload[key] = val === "" ? "" : Number(val);
    } else if (key === "website") {
      payload[key] = val ?? "";
    } else {
      payload[key] = typeof val === "string" && val.trim() === "" ? null : val;
    }
  }
  return payload;
};

/**
 * Formulario público de postulación a preselección.
 */
export default function SolicitudPublicaForm({ convocatoria }) {
  const dispatch = useDispatch();
  const [createSolicitud, { isLoading }] = useCreateSolicitudPublicaMutation();
  const [submitError, setSubmitError] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  const methods = useForm({ defaultValues: DEFAULT_VALUES });
  const { control, register, handleSubmit, reset, setError, clearErrors } = methods;

  const gradoIdValue = useWatch({ control, name: "grado_id" });
  const nacionalidadValue = useWatch({ control, name: "aspirante_nacionalidad" });
  const grados = convocatoria?.grados ?? [];
  const selectedGrado = grados.find((item) => String(item.grado_id) === String(gradoIdValue));
  const requiereCedula = Boolean(selectedGrado?.requiere_cedula_aspirante);

  const onSubmit = async (values) => {
    setSubmitError(null);
    clearErrors();

    try {
      const response = await createSolicitud(cleanPayload(values)).unwrap();
      setConfirmation({
        msg: response?.msg ?? "Hemos recibido tu solicitud de preselección.",
        codigo: response?.data?.codigo ?? null,
      });
      reset(DEFAULT_VALUES);
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
      if (err?.status === 429) {
        setSubmitError(
          backendText(429, err?.data) ?? "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
        );
      } else if (!err?.data?.errors) {
        setSubmitError(
          err?.data?.msg ?? "No pudimos registrar tu solicitud en este momento. Inténtalo nuevamente.",
        );
      }
    }
  };

  if (confirmation) {
    return <SolicitudConfirmacion confirmation={confirmation} onReset={() => setConfirmation(null)} />;
  }

  return (
    <Box
      sx={{
        p: { xs: 2.5, md: 4 },
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
      }}
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} aria-label="Formulario de preselección" noValidate>
          <Box
            aria-hidden="true"
            sx={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}
          >
            <label htmlFor="preseleccion-website">Sitio web</label>
            <input id="preseleccion-website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
          </Box>

          <Stack spacing={4}>
            {/* Bloque 1: Grado o mención */}
            <Box>
              <SectionLabel>Paso 1</SectionLabel>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
                Grado o mención a postular
              </Typography>
              <InputHook
                select
                name="grado_id"
                label="Grado o año solicitado"
                fullWidth
                rules={{ required: "Selecciona el grado o mención al que postulas." }}
              >
                {grados.map((grado) => (
                  <MenuItem key={grado.grado_id} value={String(grado.grado_id)}>
                    {grado.plan_nombre ? `${grado.nombre} · ${grado.plan_nombre}` : grado.nombre}
                  </MenuItem>
                ))}
              </InputHook>
            </Box>

            <Divider />

            <AspiranteFieldsSection requiereCedula={requiereCedula} nacionalidadValue={nacionalidadValue} />

            <Divider />

            <RepresentanteFieldsSection />

            {submitError && (
              <Alert severity="error" role="alert">
                {submitError}
              </Alert>
            )}

            <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" size="large" disabled={isLoading} endIcon={<SendOutlinedIcon />}>
                {isLoading ? "Enviando solicitud..." : "Enviar solicitud"}
              </Button>
            </Box>
          </Stack>
        </form>
      </FormProvider>
    </Box>
  );
}
