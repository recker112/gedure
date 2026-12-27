import { useState } from "react";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import ListItemText from "@mui/material/ListItemText";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import EstudianteSearchField from "./EstudianteSearchField";

function NotasCertificadasFormBody({
  periodos,
  initialStudent,
  loading,
  onSubmit,
  onClose,
}) {
  const [estudiante, setEstudiante] = useState(initialStudent);
  const [periodoIds, setPeriodoIds] = useState([]);
  const [lugarFecha, setLugarFecha] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!estudiante) return;
    onSubmit?.({
      estudiante_id: estudiante.id,
      periodo_ids: periodoIds.length > 0 ? periodoIds : null,
      lugar_fecha: lugarFecha.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
        <DialogTitle id="notas-certificadas-title">Emitir Notas Certificadas</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              Genera y descarga al instante el certificado de calificaciones (.docx) para estudiantes de Media Técnica.
            </Typography>

            <EstudianteSearchField
              value={estudiante}
              onChange={setEstudiante}
              disabled={loading}
              required
            />

            {periodos.length > 0 && (
              <FormControl size="small" fullWidth>
                <InputLabel id="nc-periodos-label">Periodos a incluir (opcional)</InputLabel>
                <Select
                  labelId="nc-periodos-label"
                  label="Periodos a incluir (opcional)"
                  multiple
                  value={periodoIds}
                  disabled={loading}
                  onChange={(e) => setPeriodoIds(typeof e.target.value === "string" ? [] : e.target.value)}
                  renderValue={(selected) =>
                    selected
                      .map((id) => periodos.find((p) => p.id === id)?.nombre ?? id)
                      .join(", ")
                  }
                >
                  {periodos.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      <Checkbox size="small" checked={periodoIds.includes(p.id)} />
                      <ListItemText primary={p.nombre} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <TextField
              label="Lugar y fecha (opcional)"
              size="small"
              fullWidth
              placeholder="Ej. Caracas, 18 de diciembre de 2026"
              value={lugarFecha}
              disabled={loading}
              slotProps={{ htmlInput: { maxLength: 120 } }}
              onChange={(e) => setLugarFecha(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" disabled={loading} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={!estudiante} loading={loading}>
            Generar y descargar
          </Button>
        </DialogActions>
      </form>
  );
}

export default function NotasCertificadasDialog({
  open,
  openKey = 0,
  periodos = [],
  initialStudent = null,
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
      aria-labelledby="notas-certificadas-title"
    >
      <NotasCertificadasFormBody
        key={openKey}
        periodos={periodos}
        initialStudent={initialStudent}
        loading={loading}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </ResponsiveDialog>
  );
}
