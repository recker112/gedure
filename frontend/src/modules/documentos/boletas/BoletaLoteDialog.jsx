import { Controller, FormProvider, useForm } from "react-hook-form";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { InputHook } from "../../../components/form/inputs/InputHook";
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
  const methods = useForm({
    defaultValues: {
      lapso_hasta: lapsoSugerido || 1,
      observacion: "",
      publicar: false,
    },
  });

  const esLote = mode === "seccion" || mode === "periodo";

  const onValid = (values) => {
    methods.clearErrors();
    onSubmit?.(
      {
        lapso_hasta: Number(values.lapso_hasta),
        observacion: values.observacion.trim() || null,
        publicar_al_terminar: esLote && canPublicar ? Boolean(values.publicar) : false,
      },
      methods.setError,
    );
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
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle id="boleta-lote-title">{MODE_TITLES[mode] ?? MODE_TITLES.seccion}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              {descripcion}
            </Typography>

            <InputHook
              name="lapso_hasta"
              select
              label="Consolidar hasta"
              size="small"
              fullWidth
              required
              disabled={loading}
              rules={{ required: "Selecciona un lapso." }}
            >
              {[1, 2, 3].map((num) => (
                <MenuItem key={num} value={num}>
                  {LAPSO_HASTA_LABELS[num]}
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="observacion"
              label="Observación institucional (opcional)"
              size="small"
              fullWidth
              multiline
              rows={2}
              disabled={loading}
              rules={{ maxLength: { value: 500, message: "Máximo 500 caracteres" } }}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />

            {esLote && canPublicar && (
              <Controller
                name="publicar"
                control={methods.control}
                render={({ field }) => (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(field.value)}
                        disabled={loading}
                        onChange={(e) => field.onChange(e.target.checked)}
                      />
                    }
                    label="Publicar automáticamente al terminar"
                  />
                )}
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
    </FormProvider>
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
