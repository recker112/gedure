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
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { InputHook } from "../../../components/form/inputs/InputHook";

/**
 * Module
 */
import { useCreateGradoMutation, useUpdateGradoMutation } from "../academicoApi";

/**
 * Diálogo para añadir o editar un grado dentro de un plan de estudio.
 */
export default function GradoDialog({ open, planId, grado = null, nextOrden = 1, onClose }) {
  const isEditing = Boolean(grado);

  const methods = useForm({
    defaultValues: { orden: "1", nombre: "", nombre_corto: "", es_egreso: false },
  });
  const { reset, control, handleSubmit, setError } = methods;

  const [createGrado, { isLoading: creating }] = useCreateGradoMutation();
  const [updateGrado, { isLoading: updating }] = useUpdateGradoMutation();
  const loading = creating || updating;

  useEffect(() => {
    if (!open) return;
    reset({
      orden: String(grado?.orden ?? nextOrden),
      nombre: grado?.nombre ?? "",
      nombre_corto: grado?.nombre_corto ?? "",
      es_egreso: Boolean(grado?.es_egreso),
    });
  }, [open, grado, nextOrden, reset]);

  const onSubmit = async (values) => {
    const body = {
      orden: Number.parseInt(values.orden, 10),
      nombre: values.nombre.trim(),
      nombre_corto: values.nombre_corto.trim(),
      es_egreso: Boolean(values.es_egreso),
    };

    const res = isEditing
      ? await updateGrado({ id: grado.id, planId, body, setError })
      : await createGrado({ planId, body, setError });

    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={loading ? undefined : onClose}
      aria-labelledby="grado-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle id="grado-dialog-title">{isEditing ? "Editar grado" : "Añadir grado"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <InputHook
                name="orden"
                label="Orden de promoción"
                type="number"
                size="small"
                fullWidth
                disabled={loading}
                rules={{
                  required: "Indica el orden",
                  min: { value: 1, message: "Mínimo 1" },
                  max: { value: 20, message: "Máximo 20" },
                }}
              />

              <InputHook
                name="nombre"
                label="Nombre del grado"
                placeholder="Ej. 1.er Año, 3.er Grado"
                size="small"
                fullWidth
                disabled={loading}
                rules={{
                  required: "Indica el nombre del grado",
                  maxLength: { value: 60, message: "Máximo 60 caracteres" },
                }}
              />

              <InputHook
                name="nombre_corto"
                label="Nombre corto"
                placeholder="Ej. 1A, 3G"
                size="small"
                fullWidth
                disabled={loading}
                rules={{
                  required: "Indica el nombre corto",
                  maxLength: { value: 20, message: "Máximo 20 caracteres" },
                }}
              />

              <Controller
                name="es_egreso"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} disabled={loading} />}
                    label="Grado terminal (egresa del plantel)"
                  />
                )}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button color="inherit" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={loading}>
              {isEditing ? "Guardar cambios" : "Añadir grado"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </ResponsiveDialog>
  );
}
