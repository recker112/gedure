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
  useCreateEvaluacionPendienteMutation,
  useSaveRevisionFinalMutation,
} from "../notasApi";
import { NOTA_MAXIMA, NOTA_MINIMA, formatNombreEstudiante } from "../notasLabels";

/**
 * Diálogo para registrar o actualizar la 1.ª o 2.ª forma de revisión (Media Técnica).
 */
export function RevisionFormaDialog({ open, target, seccionId, onClose }) {
  const methods = useForm({
    defaultValues: { nota_numerica: "", fecha: "", observaciones: "" },
  });
  const { reset, handleSubmit, setError } = methods;
  const [saveRevision, { isLoading: saving }] = useSaveRevisionFinalMutation();

  useEffect(() => {
    if (!open || !target) return;
    reset({
      nota_numerica: target.actual?.nota_numerica != null ? String(target.actual.nota_numerica) : "",
      fecha: target.actual?.fecha ?? "",
      observaciones: target.actual?.observaciones ?? "",
    });
  }, [open, target, reset]);

  const onSubmit = async (values) => {
    if (!target) return;
    const res = await saveRevision({
      seccionId,
      inscripcionId: target.inscripcionId,
      materiaId: target.materia.id,
      body: {
        forma: target.forma,
        nota_numerica: Number(values.nota_numerica),
        fecha: values.fecha || null,
        observaciones: values.observaciones?.trim() || null,
      },
      setError,
    });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open && Boolean(target)}
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="revision-forma-title"
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle id="revision-forma-title">
            {target?.forma === 2 ? "Registrar 2.ª forma de revisión" : "Registrar 1.ª forma de revisión"}
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              {target && (
                <Typography variant="body2" color="textSecondary">
                  <strong>{formatNombreEstudiante(target.estudiante)}</strong> · {target.materia.nombre}
                </Typography>
              )}

              <InputHook
                name="nota_numerica"
                label="Calificación de revisión (1–20)"
                type="number"
                size="small"
                required
                disabled={saving}
                slotProps={{ htmlInput: { min: NOTA_MINIMA, max: NOTA_MAXIMA, step: 1 } }}
                rules={{
                  required: "Indica la calificación.",
                  validate: (v) => {
                    const n = Number(v);
                    return Number.isInteger(n) && n >= NOTA_MINIMA && n <= NOTA_MAXIMA
                      ? true
                      : `Ingresa un entero entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`;
                  },
                }}
              />

              <DateHook name="fecha" label="Fecha (opcional)" size="small" disabled={saving} />

              <InputHook
                name="observaciones"
                label="Observaciones (opcional)"
                size="small"
                multiline
                minRows={2}
                disabled={saving}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button color="inherit" disabled={saving} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Guardando…" : "Guardar revisión"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </ResponsiveDialog>
  );
}

/**
 * Diálogo para registrar un momento (`1..4`) de evaluación de materia pendiente.
 */
export function MomentoPendienteDialog({ open, target, seccionId, onClose }) {
  const methods = useForm({
    defaultValues: { nota_numerica: "", fecha: "", observaciones: "" },
  });
  const { reset, handleSubmit, setError } = methods;
  const [createEval, { isLoading: saving }] = useCreateEvaluacionPendienteMutation();

  useEffect(() => {
    if (!open || !target) return;
    reset({ nota_numerica: "", fecha: "", observaciones: "" });
  }, [open, target, reset]);

  const onSubmit = async (values) => {
    if (!target) return;
    const res = await createEval({
      seccionId,
      materiaPendienteId: target.pendiente.id,
      body: {
        momento: target.momento,
        nota_numerica: Number(values.nota_numerica),
        fecha: values.fecha || null,
        observaciones: values.observaciones?.trim() || null,
      },
      setError,
    });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open && Boolean(target)}
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="momento-pendiente-title"
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle id="momento-pendiente-title">
            Momento {target?.momento} · Materia pendiente
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              {target && (
                <Typography variant="body2" color="textSecondary">
                  <strong>{formatNombreEstudiante(target.estudiante)}</strong> · {target.pendiente.materia.nombre}
                </Typography>
              )}

              <InputHook
                name="nota_numerica"
                label="Calificación (1–20)"
                type="number"
                size="small"
                required
                disabled={saving}
                slotProps={{ htmlInput: { min: NOTA_MINIMA, max: NOTA_MAXIMA, step: 1 } }}
                rules={{
                  required: "Indica la calificación.",
                  validate: (v) => {
                    const n = Number(v);
                    return Number.isInteger(n) && n >= NOTA_MINIMA && n <= NOTA_MAXIMA
                      ? true
                      : `Ingresa un entero entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`;
                  },
                }}
              />

              <DateHook name="fecha" label="Fecha (opcional)" size="small" disabled={saving} />

              <InputHook
                name="observaciones"
                label="Observaciones (opcional)"
                size="small"
                multiline
                minRows={2}
                disabled={saving}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button color="inherit" disabled={saving} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Guardando…" : "Registrar momento"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </ResponsiveDialog>
  );
}
