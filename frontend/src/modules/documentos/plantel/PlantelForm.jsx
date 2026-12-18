/**
 * React
 */
import { useEffect } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import { REQUIRED } from "../../../components/form/rules";
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import { useUpdatePlantelMutation } from "../documentosApi";

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: { xs: 2.5, sm: 3 },
};

const FIELD_GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function toFormValues(plantel) {
  return {
    nombre: plantel?.nombre ?? "",
    nombre_corto: plantel?.nombre_corto ?? "",
    codigo_dea: plantel?.codigo_dea ?? "",
    rif: plantel?.rif ?? "",
    dependencia: plantel?.dependencia ?? "",
    entidad_federal: plantel?.entidad_federal ?? "",
    municipio: plantel?.municipio ?? "",
    parroquia: plantel?.parroquia ?? "",
    ciudad: plantel?.ciudad ?? "",
    zona_educativa: plantel?.zona_educativa ?? "",
    telefono: plantel?.telefono ?? "",
    correo: plantel?.correo ?? "",
    direccion: plantel?.direccion ?? "",
    director_nombre: plantel?.director_nombre ?? "",
    director_cedula: plantel?.director_cedula ?? "",
    coordinador_evaluacion_nombre: plantel?.coordinador_evaluacion_nombre ?? "",
    coordinador_evaluacion_cedula: plantel?.coordinador_evaluacion_cedula ?? "",
  };
}

function trimOrNull(value) {
  const clean = String(value ?? "").trim();
  return clean === "" ? null : clean;
}

const maxRule = (max) => ({ value: max, message: `Máximo ${max} caracteres` });

/**
 * Formulario editable de los datos institucionales, ubicación y autoridades
 * firmantes del plantel.
 */
export default function PlantelForm({ plantel }) {
  const methods = useForm({ defaultValues: toFormValues(plantel) });
  const {
    reset,
    handleSubmit,
    setError,
    formState: { isDirty },
  } = methods;

  const [updatePlantel, { isLoading: saving }] = useUpdatePlantelMutation();

  useEffect(() => {
    reset(toFormValues(plantel));
  }, [plantel, reset]);

  const onSubmit = async (values) => {
    const body = {
      nombre: values.nombre.trim(),
      nombre_corto: values.nombre_corto.trim(),
      codigo_dea: trimOrNull(values.codigo_dea),
      rif: trimOrNull(values.rif),
      dependencia: values.dependencia.trim(),
      entidad_federal: trimOrNull(values.entidad_federal),
      municipio: trimOrNull(values.municipio),
      parroquia: trimOrNull(values.parroquia),
      ciudad: trimOrNull(values.ciudad),
      zona_educativa: trimOrNull(values.zona_educativa),
      telefono: trimOrNull(values.telefono),
      correo: trimOrNull(values.correo),
      direccion: trimOrNull(values.direccion),
      director_nombre: trimOrNull(values.director_nombre),
      director_cedula: trimOrNull(values.director_cedula),
      coordinador_evaluacion_nombre: trimOrNull(values.coordinador_evaluacion_nombre),
      coordinador_evaluacion_cedula: trimOrNull(values.coordinador_evaluacion_cedula),
    };

    await updatePlantel({ body, setError });
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={3}>
          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 2 }}>Identidad del plantel</SectionLabel>
            <Box sx={FIELD_GRID_SX}>
              <InputHook
                name="nombre"
                label="Nombre oficial del plantel"
                fullWidth
                size="small"
                rules={{ required: REQUIRED, maxLength: maxRule(160) }}
                sx={{ gridColumn: { sm: "1 / -1" } }}
              />
              <InputHook
                name="nombre_corto"
                label="Nombre corto"
                fullWidth
                size="small"
                rules={{ required: REQUIRED, maxLength: maxRule(80) }}
              />
              <InputHook
                name="dependencia"
                label="Dependencia"
                fullWidth
                size="small"
                helperText="Ej. Privada, Nacional, Estadal"
                rules={{ required: REQUIRED, maxLength: maxRule(40) }}
              />
              <InputHook
                name="codigo_dea"
                label="Código DEA"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(30) }}
              />
              <InputHook name="rif" label="RIF" fullWidth size="small" rules={{ maxLength: maxRule(25) }} />
            </Box>
          </Box>

          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 2 }}>Ubicación y contacto</SectionLabel>
            <Box sx={FIELD_GRID_SX}>
              <InputHook
                name="entidad_federal"
                label="Entidad federal"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(80) }}
              />
              <InputHook
                name="municipio"
                label="Municipio"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(80) }}
              />
              <InputHook
                name="parroquia"
                label="Parroquia"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(80) }}
              />
              <InputHook name="ciudad" label="Ciudad" fullWidth size="small" rules={{ maxLength: maxRule(80) }} />
              <InputHook
                name="zona_educativa"
                label="CDCE / Zona Educativa"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(120) }}
                sx={{ gridColumn: { sm: "1 / -1" } }}
              />
              <InputHook
                name="telefono"
                label="Teléfono"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(40) }}
              />
              <InputHook
                name="correo"
                type="email"
                label="Correo institucional"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(120) }}
              />
              <InputHook
                name="direccion"
                label="Dirección"
                fullWidth
                size="small"
                multiline
                rows={2}
                rules={{ maxLength: maxRule(255) }}
                sx={{ gridColumn: { sm: "1 / -1" } }}
              />
            </Box>
          </Box>

          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 2 }}>Autoridades firmantes</SectionLabel>
            <Box sx={FIELD_GRID_SX}>
              <InputHook
                name="director_nombre"
                label="Director(a)"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(120) }}
              />
              <InputHook
                name="director_cedula"
                label="Cédula del Director(a)"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(25) }}
              />
              <InputHook
                name="coordinador_evaluacion_nombre"
                label="Coordinador(a) de Evaluación"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(120) }}
              />
              <InputHook
                name="coordinador_evaluacion_cedula"
                label="Cédula del Coordinador(a)"
                fullWidth
                size="small"
                rules={{ maxLength: maxRule(25) }}
              />
            </Box>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", pt: 0.5 }}
          >
            <Typography variant="caption" color="textSecondary">
              {plantel.updated_at
                ? `Última actualización: ${formatDateTime(plantel.updated_at)}${
                    plantel.actualizada_por?.name ? ` por ${plantel.actualizada_por.name}` : ""
                  }`
                : "Sin modificaciones recientes."}
            </Typography>

            <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end" }}>
              <Button
                type="button"
                color="inherit"
                size="small"
                disabled={!isDirty || saving}
                onClick={() => reset(toFormValues(plantel))}
              >
                Descartar cambios
              </Button>
              <Button type="submit" variant="contained" size="small" loading={saving} disabled={!isDirty}>
                Guardar cambios
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}
