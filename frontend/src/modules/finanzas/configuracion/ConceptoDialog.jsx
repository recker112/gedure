/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useGetPlanesQuery } from "../../academico/academicoApi";
import { useStoreConceptoMutation, useUpdateConceptoMutation } from "../finanzasApi";
import { MONEDA_LABELS, NIVEL_EDUCATIVO_LABELS, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";

const TITLE_ID = "concepto-panel-title";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function ConceptoFormBody({ open, concepto, onClose, storeConcepto, updateConcepto, isBusy }) {
  const can = useCanAccess();
  const puedeVerPlanes = can({ permission: "academico.plan.show" });
  const { data: planes = [] } = useGetPlanesQuery(undefined, { skip: !open || !puedeVerPlanes });

  const isEdit = Boolean(concepto?.id);

  const methods = useForm({
    defaultValues: {
      nombre: concepto?.nombre ?? "",
      tipo: concepto?.tipo ?? "mensualidad",
      moneda: concepto?.moneda ?? "USD",
      monto: concepto?.monto ?? "",
      nivel: concepto?.nivel ?? "",
      plan_estudio_id: concepto?.plan_estudio_id ? String(concepto.plan_estudio_id) : "",
      aplica_becados: Boolean(concepto?.aplica_becados),
      activo: concepto?.activo ?? true,
    },
  });

  const nombre = useWatch({ control: methods.control, name: "nombre" }) ?? "";
  const monto = useWatch({ control: methods.control, name: "monto" }) ?? "";

  const handlePlanChange = (event) => {
    const nextPlanId = event.target.value;
    if (nextPlanId) {
      const plan = planes.find((p) => String(p.id) === nextPlanId);
      if (plan?.nivel) methods.setValue("nivel", plan.nivel);
    }
  };

  const onValid = async (values) => {
    methods.clearErrors();
    const body = {
      nombre: values.nombre.trim(),
      tipo: values.tipo,
      moneda: values.moneda,
      monto: String(values.monto).trim(),
      nivel: values.nivel || null,
      plan_estudio_id: values.plan_estudio_id ? Number(values.plan_estudio_id) : null,
      aplica_becados: Boolean(values.aplica_becados),
      activo: Boolean(values.activo),
    };

    const res = isEdit
      ? await updateConcepto({ id: concepto.id, body, setError: methods.setError })
      : await storeConcepto({ body, setError: methods.setError });

    if (!res.error) onClose();
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={methods.handleSubmit(onValid)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      >
        <Stack spacing={2.5} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          <InputHook
            name="nombre"
            label="Nombre del concepto"
            size="small"
            required
            autoFocus
            rules={{ required: "Ingresa el nombre del concepto." }}
          />

          <Box sx={GRID_2_SX}>
            <InputHook name="tipo" select label="Tipo" size="small" fullWidth>
              {Object.entries(TIPO_CONCEPTO_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </InputHook>

            <InputHook name="moneda" select label="Moneda" size="small" fullWidth>
              {Object.entries(MONEDA_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </InputHook>
          </Box>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="monto"
              label="Monto"
              size="small"
              required
              placeholder="Ej. 25.00"
              rules={{ required: "Ingresa el monto." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />

            <InputHook name="nivel" select label="Nivel (opcional)" size="small" fullWidth>
              <MenuItem value="">Todos los niveles</MenuItem>
              {Object.entries(NIVEL_EDUCATIVO_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </InputHook>
          </Box>

          {puedeVerPlanes && (
            <InputHook
              name="plan_estudio_id"
              select
              label="Plan / mención (opcional)"
              size="small"
              fullWidth
              onChange={handlePlanChange}
            >
              <MenuItem value="">Todos los planes</MenuItem>
              {planes.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>
              ))}
            </InputHook>
          )}

          <Stack spacing={0.5}>
            <Controller
              name="aplica_becados"
              control={methods.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Cobrar también a estudiantes becados"
                />
              )}
            />
            <Controller
              name="activo"
              control={methods.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Concepto activo"
                />
              )}
            />
          </Stack>
        </Stack>

        <Divider />
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
        >
          <Button onClick={onClose} disabled={isBusy}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={isBusy || !String(nombre).trim() || !String(monto).trim()}>
            {isBusy ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear concepto"}
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function ConceptoDialog({ open, openKey = 0, concepto, onClose }) {
  const isEdit = Boolean(concepto?.id);
  const [storeConcepto, { isLoading: isCreating }] = useStoreConceptoMutation();
  const [updateConcepto, { isLoading: isUpdating }] = useUpdateConceptoMutation();
  const isBusy = isCreating || isUpdating;

  return (
    <ResponsivePanel open={open} onClose={isBusy ? undefined : onClose} labelledBy={TITLE_ID} width={540}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          py: 2,
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Typography id={TITLE_ID} variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
          {isEdit ? "Editar concepto de cobro" : "Nuevo concepto de cobro"}
        </Typography>
        <IconButton onClick={onClose} disabled={isBusy} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <ConceptoFormBody
        key={openKey}
        open={open}
        concepto={concepto}
        onClose={onClose}
        storeConcepto={storeConcepto}
        updateConcepto={updateConcepto}
        isBusy={isBusy}
      />
    </ResponsivePanel>
  );
}
