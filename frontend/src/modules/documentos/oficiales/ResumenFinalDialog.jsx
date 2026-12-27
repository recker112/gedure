import { useState } from "react";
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
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { ESTADO_PERIODO_META } from "../../academico/academicoLabels";
import { useGetSeccionesQuery } from "../../academico/academicoApi";

const TIPOS_EVALUACION = [
  { value: "final", label: "Final" },
  { value: "revision", label: "Revisión" },
  { value: "materia_pendiente", label: "Materia pendiente" },
];

function ResumenFinalFormBody({
  open,
  periodos,
  defaultPeriodoId,
  loading,
  onSubmit,
  onClose,
}) {
  const [periodoId, setPeriodoId] = useState(defaultPeriodoId ?? periodos[0]?.id ?? "");
  const [seccionId, setSeccionId] = useState("");
  const [tipoEvaluacion, setTipoEvaluacion] = useState("final");
  const [mesAno, setMesAno] = useState("");

  const { data: secciones = [], isFetching: loadingSecciones } = useGetSeccionesQuery(
    periodoId ? { periodo_escolar_id: periodoId } : {},
    { skip: !open || !periodoId },
  );

  const effectiveSeccionId = secciones.some((s) => s.id === Number(seccionId))
    ? Number(seccionId)
    : (secciones[0]?.id ?? "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!effectiveSeccionId) return;
    onSubmit?.({
      seccion_id: Number(effectiveSeccionId),
      tipo_evaluacion: tipoEvaluacion,
      mes_ano: mesAno.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
        <DialogTitle id="resumen-final-title">Emitir Resumen Final</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              Genera en cola el archivo Word (.docx) de Resumen Final de Evaluación para la sección seleccionada.
            </Typography>

            <FormControl size="small" fullWidth required>
              <InputLabel id="resumen-periodo-label">Periodo escolar</InputLabel>
              <Select
                labelId="resumen-periodo-label"
                label="Periodo escolar"
                value={periodoId}
                disabled={loading}
                onChange={(e) => {
                  setPeriodoId(Number(e.target.value));
                  setSeccionId("");
                }}
              >
                {periodos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth required disabled={loading || loadingSecciones}>
              <InputLabel id="resumen-seccion-label">Sección</InputLabel>
              <Select
                labelId="resumen-seccion-label"
                label="Sección"
                value={effectiveSeccionId}
                onChange={(e) => setSeccionId(Number(e.target.value))}
              >
                {secciones.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {`${s.grado?.nombre ?? ""} ${s.letra}${s.plan?.nombre ? ` · ${s.plan.nombre}` : ""}`.trim()}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth required>
              <InputLabel id="resumen-tipo-eval-label">Tipo de evaluación</InputLabel>
              <Select
                labelId="resumen-tipo-eval-label"
                label="Tipo de evaluación"
                value={tipoEvaluacion}
                disabled={loading}
                onChange={(e) => setTipoEvaluacion(e.target.value)}
              >
                {TIPOS_EVALUACION.map((t) => (
                  <MenuItem key={t.value} value={t.value}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Mes y año (opcional)"
              size="small"
              fullWidth
              placeholder="Ej. Julio 2026"
              value={mesAno}
              disabled={loading}
              slotProps={{ htmlInput: { maxLength: 40 } }}
              onChange={(e) => setMesAno(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" disabled={loading} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={!effectiveSeccionId} loading={loading}>
            Encolar Resumen Final
          </Button>
        </DialogActions>
      </form>
  );
}

export default function ResumenFinalDialog({
  open,
  openKey = 0,
  periodos = [],
  defaultPeriodoId = null,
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
      aria-labelledby="resumen-final-title"
    >
      <ResumenFinalFormBody
        key={openKey}
        open={open}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        loading={loading}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </ResponsiveDialog>
  );
}
