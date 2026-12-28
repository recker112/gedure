/**
 * React
 */
import { useEffect } from "react";

/**
 * RHF
 */
import { Controller, FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { InputHook } from "../../../components/form/inputs/InputHook";

/**
 * Module
 */
import { useCreatePlanMutation, useUpdatePlanMutation } from "../academicoApi";

const PANEL_TITLE_ID = "plan-form-panel-title";

/**
 * Panel lateral para crear un plan de estudio (Primaria o mención de Media
 * Técnica, con opción de generar los 6 grados estándar) o editar uno existente.
 */
export default function NuevoPlanPanel({ open, plan = null, onClose, onCreated }) {
  const isEditing = Boolean(plan);

  const methods = useForm({
    defaultValues: {
      nombre: "",
      codigo_ministerio: "",
      nivel: "media_tecnica",
      crear_grados_plantilla: true,
      activo: true,
    },
  });

  const { reset, control, handleSubmit, setError } = methods;

  const [createPlan, { isLoading: creating }] = useCreatePlanMutation();
  const [updatePlan, { isLoading: updating }] = useUpdatePlanMutation();
  const loading = creating || updating;

  useEffect(() => {
    if (!open) return;
    reset({
      nombre: plan?.nombre ?? "",
      codigo_ministerio: plan?.codigo_ministerio ?? "",
      nivel: plan?.nivel ?? "media_tecnica",
      crear_grados_plantilla: true,
      activo: plan?.activo ?? true,
    });
  }, [open, plan, reset]);

  const onSubmit = async (values) => {
    if (isEditing) {
      const res = await updatePlan({
        id: plan.id,
        body: {
          nombre: values.nombre.trim(),
          codigo_ministerio: values.codigo_ministerio.trim().toUpperCase(),
          activo: values.activo,
        },
        setError,
      });
      if (!res.error) onClose();
      return;
    }

    const res = await createPlan({
      body: {
        nombre: values.nombre.trim(),
        codigo_ministerio: values.codigo_ministerio.trim().toUpperCase(),
        nivel: values.nivel,
        crear_grados_plantilla: Boolean(values.crear_grados_plantilla),
      },
      setError,
    });
    if (!res.error) {
      onClose();
      if (res.data?.data?.id) onCreated?.(res.data.data);
    }
  };

  return (
    <ResponsivePanel open={open} onClose={loading ? undefined : onClose} labelledBy={PANEL_TITLE_ID} width={480}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
        <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }}>
          {isEditing ? "Editar plan de estudio" : "Nuevo plan de estudio"}
        </Typography>
        <IconButton onClick={onClose} disabled={loading} aria-label="Cerrar panel">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <FormProvider {...methods}>
        <Box
          component="form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
        >
          <Stack spacing={2.5} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
            <InputHook
              name="nombre"
              label="Nombre del plan o mención"
              placeholder="Ej. Educación Primaria, Telemática, Contabilidad"
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica el nombre del plan",
                maxLength: { value: 100, message: "Máximo 100 caracteres" },
              }}
            />

            <InputHook
              name="codigo_ministerio"
              label="Código del ministerio"
              placeholder="Ej. 31059"
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica el código oficial del ministerio",
                maxLength: { value: 30, message: "Máximo 30 caracteres" },
              }}
            />

            {!isEditing && (
              <Controller
                name="nivel"
                control={control}
                render={({ field }) => (
                  <FormControl size="small" fullWidth required disabled={loading}>
                    <InputLabel id="plan-nivel-label">Nivel educativo</InputLabel>
                    <Select {...field} labelId="plan-nivel-label" label="Nivel educativo">
                      <MenuItem value="primaria">Primaria (1.º–6.º grado · Literal A–E)</MenuItem>
                      <MenuItem value="media_tecnica">Media Técnica (1.º–6.º año · Numérica 1–20)</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />
            )}

            {!isEditing && (
              <Controller
                name="crear_grados_plantilla"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} disabled={loading} />}
                    label="Generar los 6 grados estándar automáticamente"
                  />
                )}
              />
            )}

            {isEditing && (
              <Controller
                name="activo"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} disabled={loading} />}
                    label="Plan activo (disponible para nuevas secciones)"
                  />
                )}
              />
            )}
          </Stack>

          <Divider />
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
            <Button color="inherit" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={loading}>
              {isEditing ? "Guardar cambios" : "Crear plan"}
            </Button>
          </Stack>
        </Box>
      </FormProvider>
    </ResponsivePanel>
  );
}
