/**
 * React
 */
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Store
 */
import { backendText, handleQueryError } from "../../../store/services/ReduxDefault";
import { useCreateSolicitudPublicaMutation } from "../api/preseleccionApi";
import {
  CONDICION_VIVIENDA_OPTIONS,
  LATERALIDAD_OPTIONS,
  NACIONALIDAD_OPTIONS,
  PARENTESCO_OPTIONS,
  SECTOR_OPTIONS,
  SEXO_OPTIONS,
  TIPO_VIVIENDA_OPTIONS,
  ZONA_OPTIONS,
} from "../preseleccionLabels";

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
  const [showExtras, setShowExtras] = useState(false);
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

  const handleCopyCode = async () => {
    if (!confirmation?.codigo) return;
    try {
      await navigator.clipboard?.writeText(confirmation.codigo);
      notify.success("Código copiado al portapapeles.");
    } catch {
      notify.info(`Código de seguimiento: ${confirmation.codigo}`);
    }
  };

  if (confirmation) {
    return (
      <Box
        role="status"
        sx={{
          p: { xs: 3, md: 4 },
          bgcolor: "background.surface",
          border: 1,
          borderColor: "divider",
          borderLeft: 4,
          borderLeftColor: "success.main",
          borderRadius: 1,
        }}
      >
        <SectionLabel>Solicitud registrada</SectionLabel>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
          {confirmation.msg}
        </Typography>

        {confirmation.codigo && (
          <Box
            sx={{
              my: 3,
              p: 2.5,
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              bgcolor: "background.default",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                Tu código de seguimiento
              </Typography>
              <Typography variant="h4" component="p" sx={{ fontWeight: 700, letterSpacing: "0.04em" }}>
                {confirmation.codigo}
              </Typography>
            </Box>
            <Button variant="outlined" startIcon={<ContentCopyOutlinedIcon />} onClick={handleCopyCode}>
              Copiar código
            </Button>
          </Box>
        )}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Button
            component={Link}
            to={
              confirmation.codigo
                ? `/preseleccion/consultar?codigo=${encodeURIComponent(confirmation.codigo)}`
                : "/preseleccion/consultar"
            }
            variant="contained"
          >
            Consultar estado
          </Button>
          <Button variant="outlined" onClick={() => setConfirmation(null)}>
            Registrar otra solicitud
          </Button>
        </Stack>
      </Box>
    );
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

            {/* Bloque 2: Datos del aspirante */}
            <Box>
              <SectionLabel>Paso 2</SectionLabel>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
                Datos del aspirante
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <InputHook select name="aspirante_nacionalidad" label="Nacionalidad" fullWidth rules={{ required: "Obligatorio." }}>
                    {NACIONALIDAD_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </InputHook>
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <InputHook
                    name="aspirante_cedula"
                    label="Cédula o cédula escolar del aspirante"
                    fullWidth
                    placeholder="Ej. V-32123456"
                    helperText={
                      requiereCedula
                        ? "Obligatoria para Educación Media Técnica."
                        : "Opcional en Primaria si aún no tiene cédula escolar asignada."
                    }
                    rules={
                      requiereCedula
                        ? { required: "La cédula del aspirante es obligatoria para Educación Media Técnica." }
                        : undefined
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook
                    name="aspirante_nombres"
                    label="Nombres del aspirante"
                    fullWidth
                    rules={{ required: "Ingresa los nombres del aspirante." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook
                    name="aspirante_apellidos"
                    label="Apellidos del aspirante"
                    fullWidth
                    rules={{ required: "Ingresa los apellidos del aspirante." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DateHook
                    name="aspirante_fecha_nacimiento"
                    label="Fecha de nacimiento"
                    disableFuture
                    fullWidth
                    rules={{ required: "Indica la fecha de nacimiento." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook select name="aspirante_sexo" label="Sexo" fullWidth rules={{ required: "Selecciona el sexo." }}>
                    {SEXO_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </InputHook>
                </Grid>
                {nacionalidadValue !== "E" && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook name="aspirante_estado_nacimiento" label="Estado de nacimiento" fullWidth />
                  </Grid>
                )}
                <Grid size={{ xs: 12, sm: nacionalidadValue !== "E" ? 6 : 12 }}>
                  <InputHook name="aspirante_lugar_nacimiento" label="Lugar de nacimiento" fullWidth />
                </Grid>
                <Grid size={12}>
                  <InputHook
                    name="aspirante_direccion"
                    label="Dirección de habitación"
                    fullWidth
                    placeholder="Calle, sector, número de casa o apartamento"
                  />
                </Grid>
              </Grid>

              <Button
                type="button"
                variant="text"
                size="small"
                onClick={() => setShowExtras((prev) => !prev)}
                endIcon={showExtras ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                sx={{ mt: 2 }}
              >
                {showExtras
                  ? "Ocultar datos complementarios y procedencia académica"
                  : "Mostrar datos complementarios y procedencia académica"}
              </Button>

              <Collapse in={showExtras}>
                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook name="plantel_procedencia" label="Plantel de procedencia" fullWidth />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook name="ultimo_grado_cursado" label="Último grado o año cursado" fullWidth />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <InputHook select name="aspirante_lateralidad" label="Lateralidad" fullWidth>
                      <MenuItem value="">Sin especificar</MenuItem>
                      {LATERALIDAD_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </InputHook>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <InputHook select name="aspirante_sector" label="Sector" fullWidth>
                      <MenuItem value="">Sin especificar</MenuItem>
                      {SECTOR_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </InputHook>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <InputHook select name="aspirante_zona" label="Zona" fullWidth>
                      <MenuItem value="">Sin especificar</MenuItem>
                      {ZONA_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </InputHook>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook select name="aspirante_tipo_vivienda" label="Tipo de vivienda" fullWidth>
                      <MenuItem value="">Sin especificar</MenuItem>
                      {TIPO_VIVIENDA_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </InputHook>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook select name="aspirante_condicion_vivienda" label="Condición de vivienda" fullWidth>
                      <MenuItem value="">Sin especificar</MenuItem>
                      {CONDICION_VIVIENDA_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </InputHook>
                  </Grid>
                  <Grid size={12}>
                    <InputHook
                      name="observaciones_postulante"
                      label="Observaciones adicionales"
                      multiline
                      minRows={3}
                      fullWidth
                    />
                  </Grid>
                </Grid>
              </Collapse>
            </Box>

            <Divider />

            {/* Bloque 3: Datos del representante */}
            <Box>
              <SectionLabel>Paso 3</SectionLabel>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
                Datos del representante
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <InputHook
                    name="representante_cedula"
                    label="Cédula del representante"
                    fullWidth
                    placeholder="Ej. V-12345678"
                    rules={{ required: "Ingresa la cédula del representante." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 7 }}>
                  <InputHook
                    name="representante_nombre"
                    label="Nombre completo del representante"
                    fullWidth
                    rules={{ required: "Ingresa el nombre completo del representante." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook
                    name="representante_email"
                    label="Correo electrónico"
                    type="email"
                    fullWidth
                    rules={{ required: "Ingresa un correo electrónico válido." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook
                    name="representante_telefono"
                    label="Teléfono de contacto"
                    type="tel"
                    placeholder="0412-1234567"
                    fullWidth
                    rules={{ required: "Ingresa un teléfono de contacto." }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook
                    select
                    name="parentesco"
                    label="Parentesco con el aspirante"
                    fullWidth
                    rules={{ required: "Selecciona el parentesco." }}
                  >
                    {PARENTESCO_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </InputHook>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputHook select name="representante_sexo" label="Sexo del representante" fullWidth>
                    <MenuItem value="">Sin especificar</MenuItem>
                    {SEXO_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </InputHook>
                </Grid>
                <Grid size={12}>
                  <InputHook
                    name="representante_direccion"
                    label="Dirección del representante (si es distinta)"
                    fullWidth
                  />
                </Grid>
              </Grid>
            </Box>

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
