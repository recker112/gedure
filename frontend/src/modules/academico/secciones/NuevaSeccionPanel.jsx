/**
 * React
 */
import { useState } from "react";

/**
 * RHF
 */
import { Controller, FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Modules
 */
import { useGetUsuariosQuery } from "../../usuarios/usuariosApi";
import { useCreateSeccionMutation } from "../academicoApi";
import { ESTADO_PERIODO_META } from "../academicoLabels";

const PANEL_TITLE_ID = "nueva-seccion-panel-title";

function NuevaSeccionForm({ periodos, planes, defaultPeriodoId, defaultPlanId, onClose, onCreated }) {
  const can = useCanAccess();
  const canUsuarios = can({ permission: "usuarios.show" });

  const periodosAbiertos = periodos.filter((p) => p.estado !== "cerrado");
  const planesActivos = planes.filter((p) => p.activo);

  const initialPeriodoId =
    periodosAbiertos.find((p) => p.id === defaultPeriodoId)?.id ??
    periodosAbiertos.find((p) => p.estado === "activo")?.id ??
    periodosAbiertos[0]?.id ??
    "";

  const initialPlanId =
    planesActivos.find((p) => p.id === defaultPlanId)?.id ?? planesActivos[0]?.id ?? "";

  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId ? String(initialPlanId) : "");
  const gradosDelPlan = planesActivos.find((p) => String(p.id) === selectedPlanId)?.grados ?? [];

  const methods = useForm({
    defaultValues: {
      periodo_escolar_id: initialPeriodoId ? String(initialPeriodoId) : "",
      grado_id: gradosDelPlan[0]?.id ? String(gradosDelPlan[0].id) : "",
      letra: "A",
      codigo: "",
      capacidad: "",
      docente_guia: null,
    },
  });

  const { control, handleSubmit, setValue, setError } = methods;

  const { data: profesoresData } = useGetUsuariosQuery(
    { rol: "profesor", estado: "activos", per_page: 100 },
    { skip: !canUsuarios },
  );
  const profesores = profesoresData?.items ?? [];

  const [createSeccion, { isLoading: saving }] = useCreateSeccionMutation();

  const handlePlanChange = (nextPlanId) => {
    setSelectedPlanId(nextPlanId);
    const nextGrados = planesActivos.find((p) => String(p.id) === nextPlanId)?.grados ?? [];
    setValue("grado_id", nextGrados[0]?.id ? String(nextGrados[0].id) : "");
  };

  const onSubmit = async (values) => {
    const capacidad = values.capacidad === "" ? null : Number.parseInt(values.capacidad, 10);
    const body = {
      periodo_escolar_id: Number(values.periodo_escolar_id),
      grado_id: Number(values.grado_id),
      letra: values.letra.trim().toUpperCase(),
      codigo: values.codigo.trim() ? values.codigo.trim().toUpperCase() : null,
      capacidad: Number.isNaN(capacidad) ? null : capacidad,
      docente_guia_id: values.docente_guia?.id ?? null,
    };

    const res = await createSeccion({ body, setError });
    if (!res.error) {
      onClose();
      if (res.data?.data) onCreated?.(res.data.data);
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      >
        <Stack spacing={2.5} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          <Controller
            name="periodo_escolar_id"
            control={control}
            rules={{ required: "Selecciona un periodo escolar" }}
            render={({ field, fieldState }) => (
              <FormControl size="small" fullWidth required error={Boolean(fieldState.error)} disabled={saving}>
                <InputLabel id="nueva-seccion-periodo">Periodo escolar</InputLabel>
                <Select {...field} labelId="nueva-seccion-periodo" label="Periodo escolar">
                  {periodosAbiertos.map((p) => (
                    <MenuItem key={p.id} value={String(p.id)}>
                      {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                    </MenuItem>
                  ))}
                </Select>
                {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
              </FormControl>
            )}
          />

          <FormControl size="small" fullWidth required disabled={saving}>
            <InputLabel id="nueva-seccion-plan">Plan de estudio</InputLabel>
            <Select
              labelId="nueva-seccion-plan"
              label="Plan de estudio"
              value={selectedPlanId}
              onChange={(e) => handlePlanChange(e.target.value)}
            >
              {planesActivos.map((plan) => (
                <MenuItem key={plan.id} value={String(plan.id)}>
                  {plan.nombre}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Controller
            name="grado_id"
            control={control}
            rules={{ required: "Selecciona un grado o año" }}
            render={({ field, fieldState }) => (
              <FormControl size="small" fullWidth required error={Boolean(fieldState.error)} disabled={saving || gradosDelPlan.length === 0}>
                <InputLabel id="nueva-seccion-grado">Grado / año</InputLabel>
                <Select {...field} labelId="nueva-seccion-grado" label="Grado / año">
                  {gradosDelPlan.map((g) => (
                    <MenuItem key={g.id} value={String(g.id)}>
                      {g.nombre}
                    </MenuItem>
                  ))}
                </Select>
                {fieldState.error ? (
                  <FormHelperText>{fieldState.error.message}</FormHelperText>
                ) : gradosDelPlan.length === 0 ? (
                  <FormHelperText>Este plan aún no tiene grados configurados.</FormHelperText>
                ) : null}
              </FormControl>
            )}
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <InputHook
              name="letra"
              label="Letra"
              placeholder="A, B, U"
              size="small"
              fullWidth
              disabled={saving}
              rules={{
                required: "Indica la letra",
                maxLength: { value: 10, message: "Máximo 10 caracteres" },
              }}
            />
            <InputHook
              name="codigo"
              label="Código (opcional)"
              placeholder="Ej. 3A-TEL"
              helperText="Útil para importación masiva"
              size="small"
              fullWidth
              disabled={saving}
              rules={{ maxLength: { value: 30, message: "Máximo 30 caracteres" } }}
            />
          </Stack>

          <InputHook
            name="capacidad"
            label="Capacidad orientativa (opcional)"
            type="number"
            placeholder="Ej. 35"
            helperText="Solo informativo: avisa si se supera el cupo"
            size="small"
            fullWidth
            disabled={saving}
            slotProps={{ htmlInput: { min: 1, max: 500 } }}
            rules={{
              min: { value: 1, message: "Debe ser al menos 1" },
              max: { value: 500, message: "Máximo 500" },
            }}
          />

          {canUsuarios && (
            <Controller
              name="docente_guia"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  options={profesores}
                  value={field.value}
                  onChange={(_e, value) => field.onChange(value)}
                  getOptionLabel={(opt) => `${opt.name} (${opt.username})`}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  noOptionsText="No hay profesores activos"
                  size="small"
                  disabled={saving}
                  renderInput={(params) => (
                    <TextField {...params} label="Profesor guía (opcional)" placeholder="Busca un profesor activo" />
                  )}
                />
              )}
            />
          )}
        </Stack>

        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
          <Button color="inherit" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={saving}>
            Crear sección
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

/**
 * Panel lateral para crear una nueva sección escolar.
 */
export default function NuevaSeccionPanel({ open, periodos, planes, defaultPeriodoId, defaultPlanId, onClose, onCreated }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={PANEL_TITLE_ID} width={480}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
        <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }}>
          Nueva sección
        </Typography>
        <IconButton onClick={onClose} aria-label="Cerrar panel">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />
      {open && (
        <NuevaSeccionForm
          key={`${defaultPeriodoId ?? ""}-${defaultPlanId ?? ""}`}
          periodos={periodos}
          planes={planes}
          defaultPeriodoId={defaultPeriodoId}
          defaultPlanId={defaultPlanId}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </ResponsivePanel>
  );
}
