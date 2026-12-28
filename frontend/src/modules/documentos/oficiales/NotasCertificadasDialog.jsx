import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import ListItemText from "@mui/material/ListItemText";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import EstudianteSearchField from "./EstudianteSearchField";

function NotasCertificadasFormBody({
  periodos,
  initialStudent,
  loading,
  onSubmit,
  onClose,
}) {
  const methods = useForm({
    defaultValues: {
      estudiante: initialStudent,
      periodo_ids: [],
      lugar_fecha: "",
    },
  });

  const estudiante = useWatch({ control: methods.control, name: "estudiante" });
  const periodoIds = useWatch({ control: methods.control, name: "periodo_ids" }) ?? [];

  const mapSetError = (field, err) => {
    methods.setError(field === "estudiante_id" ? "estudiante" : field, err);
  };

  const onValid = (values) => {
    if (!values.estudiante) return;
    methods.clearErrors();
    onSubmit?.(
      {
        estudiante_id: values.estudiante.id,
        periodo_ids: values.periodo_ids.length > 0 ? values.periodo_ids : null,
        lugar_fecha: values.lugar_fecha.trim() || null,
      },
      mapSetError,
    );
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle id="notas-certificadas-title">Emitir Notas Certificadas</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              Genera y descarga al instante el certificado de calificaciones (.docx) para estudiantes de Media Técnica.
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

            {periodos.length > 0 && (
              <InputHook
                name="periodo_ids"
                select
                label="Periodos a incluir (opcional)"
                size="small"
                fullWidth
                disabled={loading}
                slotProps={{
                  select: {
                    multiple: true,
                    renderValue: (selected) =>
                      selected
                        .map((id) => periodos.find((p) => p.id === id)?.nombre ?? id)
                        .join(", "),
                  },
                }}
              >
                {periodos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    <Checkbox size="small" checked={periodoIds.includes(p.id)} />
                    <ListItemText primary={p.nombre} />
                  </MenuItem>
                ))}
              </InputHook>
            )}

            <InputHook
              name="lugar_fecha"
              label="Lugar y fecha (opcional)"
              size="small"
              fullWidth
              placeholder="Ej. Caracas, 18 de diciembre de 2026"
              disabled={loading}
              rules={{ maxLength: { value: 120, message: "Máximo 120 caracteres" } }}
              slotProps={{ htmlInput: { maxLength: 120 } }}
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
    </FormProvider>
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
