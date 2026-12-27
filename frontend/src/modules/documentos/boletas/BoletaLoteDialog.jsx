import { useState } from "react";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { LAPSO_HASTA_LABELS } from "../documentosLabels";

const MODE_TITLES = {
  seccion: "Generar boletas de la sección",
  periodo: "Generar boletas del periodo",
  individual: "Generar boleta individual",
};

/** Diálogo para lanzar la generación de boletas (lote de sección, periodo o individual). */
function BoletaLoteFormBody({
  mode,
  seccion,
  periodo,
  estudiante,
  lapsoSugerido,
  canPublicar,
  loading,
  onSubmit,
  onClose,
}) {
  const [lapsoHasta, setLapsoHasta] = useState(lapsoSugerido || 1);
  const [observacion, setObservacion] = useState("");
  const [publicar, setPublicar] = useState(false);

  const esLote = mode === "seccion" || mode === "periodo";

  const handleConfirm = (e) => {
    e.preventDefault();
    onSubmit?.({
      lapso_hasta: Number(lapsoHasta),
      observacion: observacion.trim() || null,
      publicar_al_terminar: esLote && canPublicar ? publicar : false,
    });
  };

  let descripcion = "";
  if (mode === "periodo") {
    descripcion = `Se encolará un lote por cada sección con estudiantes activos del periodo ${periodo?.nombre ?? ""}.`;
  } else if (mode === "individual") {
    descripcion = `Se generará o actualizará al instante el PDF de ${estudiante?.nombre_completo ?? ""}.`;
  } else {
    descripcion = `Se encolarán las boletas acumulativas de ${seccion?.grado ?? ""} ${seccion?.letra ?? ""}.`;
  }

  return (
    <form onSubmit={handleConfirm}>
        <DialogTitle id="boleta-lote-title">{MODE_TITLES[mode] ?? MODE_TITLES.seccion}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              {descripcion}
            </Typography>

            <FormControl size="small" fullWidth required>
              <InputLabel id="boleta-lapso-hasta-label">Consolidar hasta</InputLabel>
              <Select
                labelId="boleta-lapso-hasta-label"
                label="Consolidar hasta"
                value={lapsoHasta}
                disabled={loading}
                onChange={(e) => setLapsoHasta(Number(e.target.value))}
              >
                {[1, 2, 3].map((num) => (
                  <MenuItem key={num} value={num}>
                    {LAPSO_HASTA_LABELS[num]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Observación institucional (opcional)"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={observacion}
              disabled={loading}
              slotProps={{ htmlInput: { maxLength: 500 } }}
              onChange={(e) => setObservacion(e.target.value)}
            />

            {esLote && canPublicar && (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={publicar}
                    disabled={loading}
                    onChange={(e) => setPublicar(e.target.checked)}
                  />
                }
                label="Publicar automáticamente al terminar"
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" disabled={loading} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={loading}>
            {esLote ? "Encolar generación" : "Generar boleta"}
          </Button>
        </DialogActions>
      </form>
  );
}

export default function BoletaLoteDialog({
  open,
  openKey = 0,
  mode = "seccion",
  seccion,
  periodo,
  estudiante,
  lapsoSugerido = 1,
  canPublicar = false,
  loading = false,
  onSubmit,
  onClose,
}) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="boleta-lote-title"
    >
      <BoletaLoteFormBody
        key={openKey}
        mode={mode}
        seccion={seccion}
        periodo={periodo}
        estudiante={estudiante}
        lapsoSugerido={lapsoSugerido}
        canPublicar={canPublicar}
        loading={loading}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </ResponsiveDialog>
  );
}
