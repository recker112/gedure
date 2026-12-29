import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import {
  useCreateEvaluacionParcialMutation,
  useUpdateEvaluacionParcialMutation,
} from "../notasApi";

/**
 * Diálogo para crear o editar una evaluación parcial del cuaderno.
 * Valida que el porcentaje no supere el porcentaje disponible hasta 100 %.
 */
export default function EvaluacionParcialDialog({
  open,
  evaluacion,
  porcentajeDisponible,
  seccionId,
  materiaId,
  lapsoId,
  onClose,
}) {
  const isEdit = Boolean(evaluacion);
  const maxPorcentaje = isEdit
    ? Math.min(100, (porcentajeDisponible ?? 0) + (evaluacion?.porcentaje ?? 0))
    : Math.min(100, porcentajeDisponible ?? 100);

  const methods = useForm({
    defaultValues: { titulo: "", porcentaje: "", fecha: "" },
  });
  const { reset, handleSubmit, setError } = methods;

  const [createEval, { isLoading: creating }] = useCreateEvaluacionParcialMutation();
  const [updateEval, { isLoading: updating }] = useUpdateEvaluacionParcialMutation();
  const saving = creating || updating;

  useEffect(() => {
    if (!open) return;
    reset({
      titulo: evaluacion?.titulo ?? "",
      porcentaje: evaluacion?.porcentaje != null ? String(evaluacion.porcentaje) : "",
      fecha: evaluacion?.fecha ?? "",
    });
  }, [open, evaluacion, reset]);

  const onSubmit = async (values) => {
    const body = {
      titulo: values.titulo.trim(),
      porcentaje: Number(values.porcentaje),
      fecha: values.fecha ? values.fecha : null,
    };

    const res = isEdit
      ? await updateEval({
          id: evaluacion.id,
          seccionId,
          materiaId,
          lapsoId,
          body,
          setError,
        })
      : await createEval({
          seccionId,
          materiaId,
          lapsoId,
          body,
          setError,
        });

    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="eval-parcial-title"
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle id="eval-parcial-title">
            {isEdit ? "Editar evaluación parcial" : "Nueva evaluación parcial"}
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Typography variant="caption" color="textSecondary">
                Porcentaje máximo disponible para esta evaluación: <strong>{maxPorcentaje}%</strong>
              </Typography>

              <InputHook
                name="titulo"
                label="Título de la evaluación"
                placeholder="Ej. Taller 1, Examen escrito…"
                size="small"
                required
                disabled={saving}
                rules={{
                  required: "Indica un título para la evaluación.",
                  maxLength: { value: 120, message: "Máximo 120 caracteres." },
                }}
              />

              <InputHook
                name="porcentaje"
                label="Porcentaje (%)"
                type="number"
                size="small"
                required
                disabled={saving}
                slotProps={{ htmlInput: { min: 1, max: maxPorcentaje, step: 1 } }}
                rules={{
                  required: "Indica el porcentaje.",
                  validate: (val) => {
                    const n = Number(val);
                    if (!Number.isInteger(n) || n < 1) return "Ingresa un entero mayor o igual a 1.";
                    if (n > maxPorcentaje) return `No puede superar el ${maxPorcentaje}% disponible.`;
                    return true;
                  },
                }}
              />

              <DateHook
                name="fecha"
                label="Fecha (opcional)"
                size="small"
                disabled={saving}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button color="inherit" disabled={saving} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear evaluación"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </ResponsiveDialog>
  );
}
