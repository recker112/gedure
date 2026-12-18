/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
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

  const [notaNumerica, setNotaNumerica] = useState(() =>
    notaActual?.nota_numerica != null ? String(notaActual.nota_numerica) : "",
  );
  const [notaLiteral, setNotaLiteral] = useState(() => notaActual?.nota_literal ?? "");
  const [descripcion, setDescripcion] = useState(() => notaActual?.descripcion ?? "");
  const [motivo, setMotivo] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [corregirExistente, { isLoading: savingExisting }] = useCorregirNotaLapsoMutation();
  const [corregirNueva, { isLoading: savingNew }] = useCorregirNotaEnPlanillaMutation();
  const saving = savingExisting || savingNew;

  const parsedNum = Number(notaNumerica);
  const numValida =
    notaNumerica.trim() !== "" &&
    Number.isInteger(parsedNum) &&
    parsedNum >= NOTA_MINIMA &&
    parsedNum <= NOTA_MAXIMA;
  const literalValido = notaLiteral !== "" && descripcion.trim() !== "";
  const motivoValido = motivo.trim().length >= MOTIVO_MIN;

  const formValid = (esNumerica ? numValida : literalValido) && motivoValido;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!formValid) return;

    const payload = esNumerica
      ? { nota_numerica: parsedNum, motivo: motivo.trim() }
      : { nota_literal: notaLiteral, descripcion: descripcion.trim(), motivo: motivo.trim() };

    const result = notaActual?.id
      ? await corregirExistente({
          id: notaActual.id,
          seccionId,
          materiaId,
          lapsoId,
          ...payload,
        })
      : await corregirNueva({
          seccionId,
          materiaId,
          lapsoId,
          inscripcion_id: fila.inscripcion_id,
          ...payload,
        });

    if (!result.error) {
      onClose();
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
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
            <TextField
              label="Calificación (1–20)"
              required
              type="number"
              size="small"
              value={notaNumerica}
              onChange={(e) => setNotaNumerica(e.target.value)}
              error={submitted && !numValida}
              helperText={
                submitted && !numValida
                  ? `Ingresa un número entero entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}.`
                  : notaActual?.nota_numerica != null
                    ? `Valor actual: ${notaActual.nota_numerica}`
                    : "Sin nota previa en este lapso"
              }
              slotProps={{ htmlInput: { min: NOTA_MINIMA, max: NOTA_MAXIMA, step: 1 } }}
            />
          ) : (
            <>
              <FormControl size="small" required error={submitted && notaLiteral === ""}>
                <InputLabel id="corregir-literal-label">Literal</InputLabel>
                <Select
                  labelId="corregir-literal-label"
                  label="Literal"
                  value={notaLiteral}
                  onChange={(e) => setNotaLiteral(e.target.value)}
                >
                  {NOTA_LITERAL_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Descripción cualitativa"
                required
                multiline
                minRows={3}
                size="small"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                error={submitted && descripcion.trim() === ""}
                helperText={
                  submitted && descripcion.trim() === ""
                    ? "La descripción cualitativa es obligatoria en Primaria."
                    : ""
                }
              />
            </>
          )}

          <TextField
            label="Motivo de la corrección"
            required
            multiline
            minRows={2}
            size="small"
            placeholder="Ej. Error de transcripción verificado con acta firmada"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            error={submitted && !motivoValido}
            helperText={
              submitted && !motivoValido
                ? `Indica un motivo de al menos ${MOTIVO_MIN} caracteres.`
                : "Mínimo 5 caracteres. Se guarda en el historial de auditoría."
            }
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
