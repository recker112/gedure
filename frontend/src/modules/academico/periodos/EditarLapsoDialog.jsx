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
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { formatDateRange } from "../../../components/utils/dates";

/**
 * Module
 */
import { useUpdateLapsoMutation } from "../academicoApi";

/**
 * Diálogo para editar nombre y fechas de un lapso dentro del rango de su periodo.
 */
export default function EditarLapsoDialog({ open, lapso, periodo, onClose }) {
  const methods = useForm({
    defaultValues: { nombre: "", fecha_inicio: "", fecha_fin: "" },
  });
  const { reset, handleSubmit, setError, getValues } = methods;

  const [updateLapso, { isLoading }] = useUpdateLapsoMutation();

  useEffect(() => {
    if (!open || !lapso) return;
    reset({
      nombre: lapso.nombre ?? "",
      fecha_inicio: lapso.fecha_inicio ?? "",
      fecha_fin: lapso.fecha_fin ?? "",
    });
  }, [open, lapso, reset]);

  const onSubmit = async (values) => {
    if (!lapso) return;
    const res = await updateLapso({
      id: lapso.id,
      body: {
        nombre: values.nombre.trim(),
        fecha_inicio: values.fecha_inicio,
        fecha_fin: values.fecha_fin,
      },
      setError,
    });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={isLoading ? undefined : onClose}
      aria-labelledby="editar-lapso-title"
      maxWidth="xs"
      fullWidth
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle id="editar-lapso-title">Editar lapso</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {periodo && (
                <Typography variant="caption" color="textSecondary">
                  Rango del periodo {periodo.nombre}: {formatDateRange(periodo.fecha_inicio, periodo.fecha_fin)}
                </Typography>
              )}

              <InputHook
                name="nombre"
                label="Nombre del lapso"
                size="small"
                fullWidth
                disabled={isLoading}
                rules={{
                  required: "Indica el nombre del lapso",
                  maxLength: { value: 40, message: "Máximo 40 caracteres" },
                }}
              />

              <DateHook
                name="fecha_inicio"
                label="Fecha de inicio"
                size="small"
                fullWidth
                disabled={isLoading}
                minDate={periodo?.fecha_inicio}
                maxDate={periodo?.fecha_fin}
                rules={{ required: "Indica la fecha de inicio" }}
              />

              <DateHook
                name="fecha_fin"
                label="Fecha de fin"
                size="small"
                fullWidth
                disabled={isLoading}
                minDate={periodo?.fecha_inicio}
                maxDate={periodo?.fecha_fin}
                rules={{
                  required: "Indica la fecha de fin",
                  validate: (val) => {
                    const inicio = getValues("fecha_inicio");
                    return !inicio || val >= inicio || "La fecha de fin debe ser igual o posterior a la de inicio";
                  },
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button color="inherit" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={isLoading}>
              Guardar cambios
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </ResponsiveDialog>
  );
}
