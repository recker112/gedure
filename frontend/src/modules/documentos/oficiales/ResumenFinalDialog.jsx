import { FormProvider, useForm, useWatch } from "react-hook-form";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { InputHook } from "../../../components/form/inputs/InputHook";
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
  const methods = useForm({
    defaultValues: {
      periodo_id: defaultPeriodoId ?? periodos[0]?.id ?? "",
      seccion_id: "",
      tipo_evaluacion: "final",
      mes_ano: "",
    },
  });

  const periodoId = useWatch({ control: methods.control, name: "periodo_id" });
  const seccionId = useWatch({ control: methods.control, name: "seccion_id" });

  const { data: secciones = [], isFetching: loadingSecciones } = useGetSeccionesQuery(
    periodoId ? { periodo_escolar_id: periodoId } : {},
    { skip: !open || !periodoId },
  );

  const effectiveSeccionId = secciones.some((s) => s.id === Number(seccionId))
    ? Number(seccionId)
    : (secciones[0]?.id ?? "");

  const onValid = (values) => {
    if (!effectiveSeccionId) return;
    methods.clearErrors();
    onSubmit?.(
      {
        seccion_id: Number(effectiveSeccionId),
        tipo_evaluacion: values.tipo_evaluacion,
        mes_ano: values.mes_ano.trim() || null,
      },
      methods.setError,
    );
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle id="resumen-final-title">Emitir Resumen Final</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="textSecondary">
              Genera en cola el archivo Word (.docx) de Resumen Final de Evaluación para la sección seleccionada.
            </Typography>

            <InputHook
              name="periodo_id"
              select
              label="Periodo escolar"
              size="small"
              fullWidth
              required
              disabled={loading}
              onChange={() => methods.setValue("seccion_id", "")}
            >
              {periodos.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="seccion_id"
              select
              label="Sección"
              size="small"
              fullWidth
              required
              disabled={loading || loadingSecciones}
              value={effectiveSeccionId}
            >
              {secciones.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {`${s.grado?.nombre ?? ""} ${s.letra}${s.plan?.nombre ? ` · ${s.plan.nombre}` : ""}`.trim()}
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="tipo_evaluacion"
              select
              label="Tipo de evaluación"
              size="small"
              fullWidth
              required
              disabled={loading}
            >
              {TIPOS_EVALUACION.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="mes_ano"
              label="Mes y año (opcional)"
              size="small"
              fullWidth
              placeholder="Ej. Julio 2026"
              disabled={loading}
              rules={{ maxLength: { value: 40, message: "Máximo 40 caracteres" } }}
              slotProps={{ htmlInput: { maxLength: 40 } }}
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
    </FormProvider>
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
