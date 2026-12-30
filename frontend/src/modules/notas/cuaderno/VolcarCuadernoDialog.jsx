import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { useVolcarCuadernoLapsoMutation } from "../notasApi";

/**
 * Diálogo de confirmación para volcar las notas proyectadas del cuaderno
 * (cuando suma 100 % y la carga está abierta) hacia `notas_lapso`.
 */
export default function VolcarCuadernoDialog({
  open,
  estudiantes = [],
  seccionId,
  materiaId,
  lapsoId,
  onClose,
}) {
  const [tratarVaciasComoCero, setTratarVaciasComoCero] = useState(false);
  const [volcar, { isLoading: saving }] = useVolcarCuadernoLapsoMutation();

  const completos = estudiantes.filter((e) => e.nota_proyectada !== null).length;
  const conCeros = estudiantes.filter((e) => e.nota_proyectada_con_ceros !== null).length;
  const aVolcar = tratarVaciasComoCero ? conCeros : completos;
  const omitidos = Math.max(0, estudiantes.length - aVolcar);

  const handleConfirm = async () => {
    const res = await volcar({
      seccionId,
      materiaId,
      lapsoId,
      tratar_vacias_como_cero: tratarVaciasComoCero,
    });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="volcar-cuaderno-title"
    >
      <DialogTitle id="volcar-cuaderno-title">Volcar definitivas al lapso</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2">
            Se calculará la nota definitiva ponderada (redondeo oficial 1–20) de cada estudiante y se guardará en la planilla oficial del lapso con origen <strong>Cuaderno</strong>.
          </Typography>

          <Alert severity={aVolcar > 0 ? "info" : "warning"}>
            {aVolcar > 0
              ? `Se volcarán ${aVolcar} de ${estudiantes.length} estudiantes${omitidos > 0 ? ` (${omitidos} quedarán sin cambios por tener evaluaciones pendientes)` : ""}.`
              : "Ningún estudiante tiene todas las evaluaciones calificadas. Activa la opción inferior si deseas contar las celdas vacías como 0."}
          </Alert>

          <FormControlLabel
            control={
              <Switch
                checked={tratarVaciasComoCero}
                onChange={(e) => setTratarVaciasComoCero(e.target.checked)}
                disabled={saving}
              />
            }
            label="Tratar evaluaciones vacías como 0 al calcular la definitiva"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button color="inherit" disabled={saving} onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          disabled={saving || aVolcar === 0}
          onClick={handleConfirm}
        >
          {saving ? "Volcando…" : `Volcar ${aVolcar} ${aVolcar === 1 ? "nota" : "notas"}`}
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
