import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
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
  const methods = useForm({
    defaultValues: {
      estudiante: initialStudent,
      periodo_escolar_id: defaultPeriodoId ?? periodos[0]?.id ?? "",
      destinatario: "",
      motivo: "",
      fecha_emision: "",
    },
  });

  const estudiante = useWatch({ control: methods.control, name: "estudiante" });
  const periodoId = useWatch({ control: methods.control, name: "periodo_escolar_id" });

  const mapSetError = (field, err) => {
    methods.setError(field === "estudiante_id" ? "estudiante" : field, err);
  };

  const onValid = (values) => {
    if (!values.estudiante || !values.periodo_escolar_id) return;
    methods.clearErrors();
    onSubmit?.(
      {
        estudiante_id: values.estudiante.id,
        periodo_escolar_id: Number(values.periodo_escolar_id),
        destinatario: trimOrNull(values.destinatario),
        motivo: trimOrNull(values.motivo),
        fecha_emision: trimOrNull(values.fecha_emision),
      },
      mapSetError,
    );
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

            <Controller
              name="estudiante"
              control={methods.control}
              rules={{ required: "Selecciona un estudiante." }}
              render={({ field, fieldState }) => (
                <EstudianteSearchField
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  disabled={loading}
                  required
                />
              )}
            />

            <InputHook
              name="periodo_escolar_id"
              select
              label="Periodo escolar"
              size="small"
              fullWidth
              required
              disabled={loading}
              rules={{ required: "Selecciona un periodo escolar." }}
            >
              {periodos.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                </MenuItem>
              ))}
            </InputHook>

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
