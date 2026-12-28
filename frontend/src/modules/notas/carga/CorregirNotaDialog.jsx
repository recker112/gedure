/**
 * React Hook Form
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import {
  useCorregirNotaEnPlanillaMutation,
  useCorregirNotaLapsoMutation,
} from "../notasApi";
import {
  NOTA_LITERAL_OPTIONS,
  NOTA_MAXIMA,
  NOTA_MINIMA,
  formatNombreEstudiante,
} from "../notasLabels";

const MOTIVO_MIN = 5;

/**
 * Contenido del formulario de corrección post-cierre (se remonta al cambiar
 * de estudiante mediante `key` para inicializar su estado sin `useEffect`).
 */
function CorregirNotaForm({ fila, escala, seccionId, materiaId, lapsoId, onClose }) {
  const esNumerica = escala === "numerica";
  const notaActual = fila.nota;

  const methods = useForm({
    defaultValues: {
      nota_numerica: notaActual?.nota_numerica != null ? String(notaActual.nota_numerica) : "",
      nota_literal: notaActual?.nota_literal ?? "",
      descripcion: notaActual?.descripcion ?? "",
      motivo: "",
    },
  });

  const [corregirExistente, { isLoading: savingExisting }] = useCorregirNotaLapsoMutation();
  const [corregirNueva, { isLoading: savingNew }] = useCorregirNotaEnPlanillaMutation();
  const saving = savingExisting || savingNew;

  const onValid = async (values) => {
    methods.clearErrors();
    const payload = esNumerica
      ? { nota_numerica: Number(values.nota_numerica), motivo: values.motivo.trim() }
      : {
          nota_literal: values.nota_literal,
          descripcion: values.descripcion.trim(),
          motivo: values.motivo.trim(),
        };

    const result = notaActual?.id
      ? await corregirExistente({
          id: notaActual.id,
          seccionId,
          materiaId,
          lapsoId,
          ...payload,
          setError: methods.setError,
        })
      : await corregirNueva({
          seccionId,
          materiaId,
          lapsoId,
          inscripcion_id: fila.inscripcion_id,
          ...payload,
          setError: methods.setError,
        });

    if (!result.error) {
      onClose();
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle id="corregir-nota-title">Corregir calificación</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="textSecondary">
              Estudiante: <strong>{formatNombreEstudiante(fila.estudiante)}</strong>
            </Typography>

            <Alert severity="warning">
              Esta corrección quedará registrada de forma permanente en la bitácora con tu usuario y el motivo indicado.
            </Alert>

            {esNumerica ? (
              <InputHook
                name="nota_numerica"
                label="Calificación (1–20)"
                required
                type="number"
                size="small"
                rules={{
                  validate: (value) => {
                    const str = String(value ?? "").trim();
                    const parsed = Number(str);
                    if (str === "" || !Number.isInteger(parsed) || parsed < NOTA_MINIMA || parsed > NOTA_MAXIMA) {
                      return `Ingresa un número entero entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`;
                    }
                    return true;
                  },
                }}
                helperText={
                  notaActual?.nota_numerica != null
                    ? `Valor actual: ${notaActual.nota_numerica}`
                    : "Sin nota previa en este lapso"
                }
                slotProps={{ htmlInput: { min: NOTA_MINIMA, max: NOTA_MAXIMA, step: 1 } }}
              />
            ) : (
              <>
                <InputHook
                  name="nota_literal"
                  select
                  label="Literal"
                  size="small"
                  required
                  rules={{ required: "Selecciona un literal." }}
                >
                  {NOTA_LITERAL_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </InputHook>

                <InputHook
                  name="descripcion"
                  label="Descripción cualitativa"
                  required
                  multiline
                  minRows={3}
                  size="small"
                  rules={{
                    validate: (v) =>
                      String(v ?? "").trim() !== "" || "La descripción cualitativa es obligatoria en Primaria.",
                  }}
                />
              </>
            )}

            <InputHook
              name="motivo"
              label="Motivo de la corrección"
              required
              multiline
              minRows={2}
              size="small"
              placeholder="Ej. Error de transcripción verificado con acta firmada"
              rules={{
                validate: (v) =>
                  String(v ?? "").trim().length >= MOTIVO_MIN ||
                  `Indica un motivo de al menos ${MOTIVO_MIN} caracteres.`,
              }}
              helperText="Mínimo 5 caracteres. Se guarda en el historial de auditoría."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button color="inherit" disabled={saving} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" color="warning" disabled={saving}>
            {saving ? "Guardando…" : "Guardar corrección"}
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}

/**
 * Diálogo de corrección post-cierre (`PATCH /notas/lapso/:id/corregir` o
 * `POST /notas/secciones/:s/materias/:m/lapsos/:l/corregir`).
 */
export default function CorregirNotaDialog({
  open,
  fila,
  escala,
  seccionId,
  materiaId,
  lapsoId,
  onClose,
}) {
  return (
    <ResponsiveDialog
      open={open && Boolean(fila)}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="corregir-nota-title"
    >
      {fila && (
        <CorregirNotaForm
          key={`${fila.inscripcion_id}-${fila.nota?.id ?? "new"}-${fila.nota?.updated_at ?? ""}`}
          fila={fila}
          escala={escala}
          seccionId={seccionId}
          materiaId={materiaId}
          lapsoId={lapsoId}
          onClose={onClose}
        />
      )}
    </ResponsiveDialog>
  );
}
