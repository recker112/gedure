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
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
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
import { useCreateMateriaMutation, useUpdateMateriaMutation } from "../academicoApi";

const PANEL_TITLE_ID = "materia-panel-title";

/**
 * Panel lateral para crear o editar una materia del catálogo único del plantel.
 */
export default function MateriaPanel({ open, materia = null, onClose }) {
  const isEditing = Boolean(materia);

  const methods = useForm({
    defaultValues: {
      codigo: "",
      nombre: "",
      nombre_corto: "",
      area: "",
      es_pasantia: false,
      activa: true,
    },
  });
  const { reset, control, handleSubmit, setError } = methods;

  const [createMateria, { isLoading: creating }] = useCreateMateriaMutation();
  const [updateMateria, { isLoading: updating }] = useUpdateMateriaMutation();
  const loading = creating || updating;

  useEffect(() => {
    if (!open) return;
    reset({
      codigo: materia?.codigo ?? "",
      nombre: materia?.nombre ?? "",
      nombre_corto: materia?.nombre_corto ?? "",
      area: materia?.area ?? "",
      es_pasantia: Boolean(materia?.es_pasantia),
      activa: materia?.activa ?? true,
    });
  }, [open, materia, reset]);

  const onSubmit = async (values) => {
    const body = {
      codigo: values.codigo.trim().toUpperCase(),
      nombre: values.nombre.trim(),
      nombre_corto: values.nombre_corto.trim(),
      area: values.area.trim() || null,
      es_pasantia: Boolean(values.es_pasantia),
      ...(isEditing ? { activa: Boolean(values.activa) } : {}),
    };

    const res = isEditing
      ? await updateMateria({ id: materia.id, body, setError })
      : await createMateria({ body, setError });

    if (!res.error) onClose();
  };

  return (
    <ResponsivePanel open={open} onClose={loading ? undefined : onClose} labelledBy={PANEL_TITLE_ID} width={480}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
        <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }}>
          {isEditing ? "Editar materia" : "Nueva materia"}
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
              name="codigo"
              label="Código"
              placeholder="Ej. MAT, CAST, PROG1, PAS"
              size="small"
              fullWidth
              disabled={loading}
              helperText="Se normaliza automáticamente en mayúsculas."
              rules={{
                required: "Indica el código de la materia",
                maxLength: { value: 20, message: "Máximo 20 caracteres" },
              }}
            />

            <InputHook
              name="nombre"
              label="Nombre completo"
              placeholder="Ej. Matemática"
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica el nombre de la materia",
                maxLength: { value: 120, message: "Máximo 120 caracteres" },
              }}
            />

            <InputHook
              name="nombre_corto"
              label="Nombre corto (boletas y tablas)"
              placeholder="Ej. Mat."
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica el nombre corto",
                maxLength: { value: 40, message: "Máximo 40 caracteres" },
              }}
            />

            <InputHook
              name="area"
              label="Área (opcional)"
              placeholder="Ej. Ciencias, Humanidades, Técnica"
              size="small"
              fullWidth
              disabled={loading}
              rules={{ maxLength: { value: 80, message: "Máximo 80 caracteres" } }}
            />

            <Controller
              name="es_pasantia"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} disabled={loading} />}
                  label="Es pasantía profesional (6.º año)"
                />
              )}
            />

            {isEditing && (
              <Controller
                name="activa"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} disabled={loading} />}
                    label="Materia activa en el catálogo"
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
              {isEditing ? "Guardar cambios" : "Crear materia"}
            </Button>
          </Stack>
        </Box>
      </FormProvider>
    </ResponsivePanel>
  );
}
