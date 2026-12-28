/**
 * React
 */
import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import { notify } from "../../../components/notify/notify";
import MarkdownEditor from "../../../components/ui/MarkdownEditor";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useGetPeriodosQuery, useGetPlanesQuery } from "../../academico/academicoApi";
import {
  useCreateConvocatoriaMutation,
  useGetConvocatoriaQuery,
  useUpdateConvocatoriaMutation,
} from "../api/preseleccionApi";

const TITLE_ID = "convocatoria-panel-titulo";

function buildInitialCupos(convocatoria) {
  const map = {};
  for (const item of convocatoria?.cupos ?? []) {
    map[item.grado_id] = {
      activo: Boolean(item.activo),
      cupos: item.cupos === null || item.cupos === undefined ? "" : String(item.cupos),
    };
  }
  return map;
}

function buildPlanGroups(planes, convocatoria) {
  if (planes.length > 0) {
    return planes
      .filter((plan) => Array.isArray(plan.grados) && plan.grados.length > 0)
      .map((plan) => ({
        id: plan.id,
        nombre: plan.nombre,
        grados: plan.grados.map((grado) => ({
          id: grado.id,
          nombre: grado.nombre,
        })),
      }));
  }

  const byPlan = new Map();
  for (const cupo of convocatoria?.cupos ?? []) {
    const key = cupo.plan_estudio_id ?? 0;
    if (!byPlan.has(key)) {
      byPlan.set(key, { id: key, nombre: cupo.plan_nombre || "Grados configurados", grados: [] });
    }
    byPlan.get(key).grados.push({ id: cupo.grado_id, nombre: cupo.grado_nombre });
  }
  return Array.from(byPlan.values());
}

function ConvocatoriaForm({ convocatoria, periodos, planes, onClose }) {
  const dispatch = useDispatch();
  const [cuposMap, setCuposMap] = useState(() => buildInitialCupos(convocatoria));
  const [domainError, setDomainError] = useState(null);

  const [createConvocatoria, { isLoading: creating }] = useCreateConvocatoriaMutation();
  const [updateConvocatoria, { isLoading: updating }] = useUpdateConvocatoriaMutation();
  const saving = creating || updating;

  const periodoOptions = periodos.filter(
    (p) => p.estado !== "cerrado" || Number(p.id) === Number(convocatoria?.periodo_escolar?.id),
  );
  if (
    convocatoria?.periodo_escolar &&
    !periodoOptions.some((p) => Number(p.id) === Number(convocatoria.periodo_escolar.id))
  ) {
    periodoOptions.unshift(convocatoria.periodo_escolar);
  }

  const planGroups = buildPlanGroups(planes, convocatoria);

  const methods = useForm({
    defaultValues: {
      periodo_escolar_id: convocatoria?.periodo_escolar?.id
        ? String(convocatoria.periodo_escolar.id)
        : periodoOptions[0]
          ? String(periodoOptions[0].id)
          : "",
      titulo: convocatoria?.titulo ?? "",
      fecha_inicio: convocatoria?.fecha_inicio ?? "",
      fecha_fin: convocatoria?.fecha_fin ?? "",
      descripcion: convocatoria?.descripcion ?? "",
      instrucciones: convocatoria?.instrucciones ?? "",
    },
  });

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = methods;

  const toggleGrado = (gradoId, activo) => {
    setCuposMap((prev) => ({
      ...prev,
      [gradoId]: { activo, cupos: prev[gradoId]?.cupos ?? "" },
    }));
  };

  const changeCupo = (gradoId, cupos) => {
    setCuposMap((prev) => ({
      ...prev,
      [gradoId]: { activo: Boolean(prev[gradoId]?.activo), cupos },
    }));
  };

  const onSubmit = async (values) => {
    setDomainError(null);
    clearErrors();

    const allGradoIds = planGroups.flatMap((group) => group.grados.map((grado) => grado.id));
    const cuposPayload = [];

    for (const gradoId of allGradoIds) {
      const entry = cuposMap[gradoId];
      if (!entry?.activo && !entry?.cupos) continue;
      const trimmed = String(entry?.cupos ?? "").trim();
      cuposPayload.push({
        grado_id: Number(gradoId),
        activo: Boolean(entry?.activo),
        cupos: trimmed === "" ? null : Number(trimmed),
      });
    }

    const body = {
      periodo_escolar_id: Number(values.periodo_escolar_id),
      titulo: values.titulo,
      fecha_inicio: values.fecha_inicio || null,
      fecha_fin: values.fecha_fin || null,
      descripcion: values.descripcion || null,
      instrucciones: values.instrucciones || null,
      cupos: cuposPayload,
    };

    try {
      if (convocatoria?.id) {
        await updateConvocatoria({ id: convocatoria.id, ...body }).unwrap();
        notify.success("Convocatoria actualizada.");
      } else {
        await createConvocatoria(body).unwrap();
        notify.success("Convocatoria creada en borrador.");
      }
      onClose();
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
      if (!err?.data?.errors && err?.data?.msg) {
        setDomainError(err.data.msg);
      }
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{
            px: 3,
            py: 2,
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography id={TITLE_ID} variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              {convocatoria?.id ? "Editar convocatoria" : "Nueva convocatoria"}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Define fechas, instrucciones y los grados habilitados con sus cupos.
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Cerrar panel" size="small">
            <CloseIcon />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: "auto", p: 3, bgcolor: "background.default" }}>
          <Stack spacing={2.5}>
            {domainError && <Alert severity="error">{domainError}</Alert>}

            <InputHook
              select
              name="periodo_escolar_id"
              label="Periodo escolar"
              fullWidth
              rules={{ required: "Selecciona el periodo escolar." }}
            >
              {periodoOptions.map((periodo) => (
                <MenuItem key={periodo.id} value={String(periodo.id)}>
                  {periodo.nombre}
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="titulo"
              label="Título de la convocatoria"
              fullWidth
              rules={{ required: "Ingresa el título de la convocatoria." }}
            />

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateHook name="fecha_inicio" label="Fecha de inicio (opcional)" fullWidth />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DateHook name="fecha_fin" label="Fecha de cierre (opcional)" fullWidth />
              </Grid>
            </Grid>

            <Controller
              name="descripcion"
              control={control}
              render={({ field }) => (
                <MarkdownEditor
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  label="Descripción"
                  disabled={saving}
                  error={Boolean(errors.descripcion)}
                  helperText={errors.descripcion?.message}
                />
              )}
            />

            <Controller
              name="instrucciones"
              control={control}
              render={({ field }) => (
                <MarkdownEditor
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  label="Instrucciones y recaudos"
                  disabled={saving}
                  error={Boolean(errors.instrucciones)}
                  helperText={errors.instrucciones?.message}
                />
              )}
            />

            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                Grados habilitados y cupos
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 1.5 }}>
                Deja el campo de cupos vacío para permitir postulaciones sin límite.
              </Typography>

              {planGroups.length === 0 ? (
                <Alert severity="info">
                  No hay planes de estudio con grados disponibles para habilitar.
                </Alert>
              ) : (
                <Stack spacing={2}>
                  {planGroups.map((group) => (
                    <Box
                      key={group.id}
                      sx={{
                        p: 2,
                        bgcolor: "background.surface",
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 1,
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                        {group.nombre}
                      </Typography>
                      <Stack divider={<Divider />} spacing={0}>
                        {group.grados.map((grado) => {
                          const entry = cuposMap[grado.id] ?? { activo: false, cupos: "" };
                          return (
                            <Stack
                              key={grado.id}
                              direction={{ xs: "column", sm: "row" }}
                              spacing={1.5}
                              sx={{ py: 1.25, alignItems: { sm: "center" }, justifyContent: "space-between" }}
                            >
                              <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                <Switch
                                  size="small"
                                  checked={Boolean(entry.activo)}
                                  slotProps={{ input: { "aria-label": `Habilitar ${grado.nombre} de ${group.nombre}` } }}
                                  onChange={(e) => toggleGrado(grado.id, e.target.checked)}
                                />
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                  {grado.nombre}
                                </Typography>
                              </Stack>
                              <TextField
                                size="small"
                                type="number"
                                label="Cupos"
                                placeholder="Sin límite"
                                value={entry.cupos}
                                disabled={!entry.activo}
                                onChange={(e) => changeCupo(grado.id, e.target.value)}
                                slotProps={{ htmlInput: { min: 1, max: 1000 } }}
                                sx={{ width: { xs: "100%", sm: 130 } }}
                              />
                            </Stack>
                          );
                        })}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 3,
            py: 1.75,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <Button type="button" color="inherit" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? "Guardando..." : "Guardar convocatoria"}
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function ConvocatoriaPanel({ open, convocatoriaId, formKey, onClose }) {
  const can = useCanAccess();
  const canPeriodos = can({ permission: "academico.periodo.show" });
  const canPlanes = can({ permission: "academico.plan.show" });

  const { data: detailRes, isLoading: loadingDetail } = useGetConvocatoriaQuery(convocatoriaId, {
    skip: !open || !convocatoriaId,
  });
  const { data: periodos = [], isLoading: loadingPeriodos } = useGetPeriodosQuery(undefined, {
    skip: !open || !canPeriodos,
  });
  const { data: planes = [], isLoading: loadingPlanes } = useGetPlanesQuery(
    { activo: true },
    { skip: !open || !canPlanes },
  );

  const loading = (Boolean(convocatoriaId) && loadingDetail) || loadingPeriodos || loadingPlanes;
  const convocatoria = convocatoriaId ? detailRes?.data ?? null : null;

  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={600}>
      {loading ? (
        <Box sx={{ p: 3, bgcolor: "background.default", height: "100%" }}>
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={200} />
          </Stack>
        </Box>
      ) : (
        <ConvocatoriaForm
          key={`${formKey}-${convocatoria?.id ?? "new"}`}
          convocatoria={convocatoria}
          periodos={periodos}
          planes={planes}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
