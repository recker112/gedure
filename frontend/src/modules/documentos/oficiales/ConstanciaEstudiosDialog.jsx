import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { ESTADO_PERIODO_META } from "../../academico/academicoLabels";
import EstudianteSearchField from "./EstudianteSearchField";

const trimOrNull = (val) => {
  const clean = String(val ?? "").trim();
  return clean === "" ? null : clean;
};

function ConstanciaEstudiosFormBody({
  periodos,
  defaultPeriodoId,
  initialStudent,
  loading,
  onSubmit,
  onClose,
}) {
  const [estudiante, setEstudiante] = useState(initialStudent);
  const [periodoId, setPeriodoId] = useState(defaultPeriodoId ?? periodos[0]?.id ?? "");

  const methods = useForm({
    defaultValues: {
      destinatario: "",
      motivo: "",
      fecha_emision: "",
    },
  });

  const onValid = (values) => {
    if (!estudiante || !periodoId) return;
    onSubmit?.({
      estudiante_id: estudiante.id,
      periodo_escolar_id: Number(periodoId),
      destinatario: trimOrNull(values.destinatario),
      motivo: trimOrNull(values.motivo),
      fecha_emision: trimOrNull(values.fecha_emision),
    });
  };

  return (
    <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onValid)} noValidate>
          <DialogTitle id="constancia-estudios-title">Emitir Constancia de Estudios</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Typography variant="body2" color="textSecondary">
                Genera y descarga al instante la constancia de inscripción activa (.docx) para el periodo seleccionado.
              </Typography>

              <EstudianteSearchField
                value={estudiante}
                onChange={setEstudiante}
                disabled={loading}
                required
              />

              <FormControl size="small" fullWidth required>
                <InputLabel id="constancia-periodo-label">Periodo escolar</InputLabel>
                <Select
                  labelId="constancia-periodo-label"
                  label="Periodo escolar"
                  value={periodoId}
                  disabled={loading}
                  onChange={(e) => setPeriodoId(Number(e.target.value))}
                >
                  {periodos.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <InputHook
                name="destinatario"
                label="Destinatario (opcional)"
                size="small"
                fullWidth
                disabled={loading}
                helperText="Por defecto: A quien pueda interesar"
                rules={{ maxLength: { value: 120, message: "Máximo 120 caracteres" } }}
              />

              <InputHook
                name="motivo"
                label="Motivo (opcional)"
                size="small"
                fullWidth
                disabled={loading}
                rules={{ maxLength: { value: 200, message: "Máximo 200 caracteres" } }}
              />

              <DateHook
                name="fecha_emision"
                label="Fecha de emisión (opcional)"
                size="small"
                fullWidth
                disabled={loading}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button color="inherit" disabled={loading} onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!estudiante || !periodoId}
              loading={loading}
            >
              Generar y descargar
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
  );
}

export default function ConstanciaEstudiosDialog({
  open,
  openKey = 0,
  periodos = [],
  defaultPeriodoId = null,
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
      aria-labelledby="constancia-estudios-title"
    >
      <ConstanciaEstudiosFormBody
        key={openKey}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        initialStudent={initialStudent}
        loading={loading}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </ResponsiveDialog>
  );
}
