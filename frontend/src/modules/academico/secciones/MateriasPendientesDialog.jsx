/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import HighlightOffOutlinedIcon from "@mui/icons-material/HighlightOffOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import {
  useCreateMateriaPendienteMutation,
  useDeleteMateriaPendienteMutation,
  useGetMateriasQuery,
  useGetPlanQuery,
  useUpdateMateriaPendienteMutation,
} from "../academicoApi";
import { ESTADO_PENDIENTE_META } from "../academicoLabels";

function MateriasPendientesContent({
  seccion,
  inscripcion,
  canCreate,
  canUpdate,
  canDestroy,
  periodoCerrado,
  onClose,
}) {
  const methods = useForm({
    defaultValues: {
      materia: null,
      grado_origen_id: "",
      observaciones: "",
    },
  });

  const materia = useWatch({ control: methods.control, name: "materia" });
  const gradoOrigenId = useWatch({ control: methods.control, name: "grado_origen_id" });

  const { data: materias = [] } = useGetMateriasQuery({ activa: true }, { skip: !canCreate || periodoCerrado });
  const { data: plan } = useGetPlanQuery(seccion.plan?.id, {
    skip: !seccion.plan?.id || !canCreate || periodoCerrado,
  });

  const [createPendiente, { isLoading: creating }] = useCreateMateriaPendienteMutation();
  const [updatePendiente, { isLoading: updating }] = useUpdateMateriaPendienteMutation();
  const [deletePendiente, { isLoading: deleting }] = useDeleteMateriaPendienteMutation();
  const busy = creating || updating || deleting;

  const pendientes = inscripcion.materias_pendientes ?? [];
  const activas = pendientes.filter((p) => p.estado === "pendiente");
  const gradosPlan = (plan?.grados ?? []).filter((g) => g.orden <= (seccion.grado?.orden ?? 99));
  const idsRegistrados = new Set(pendientes.map((p) => p.materia_id));
  const materiasDisponibles = materias.filter((m) => !idsRegistrados.has(m.id));

  const nombre = inscripcion.estudiante
    ? `${inscripcion.estudiante.apellidos}, ${inscripcion.estudiante.nombres}`
    : `Estudiante #${inscripcion.estudiante_id}`;

  const mapSetError = (field, err) => {
    methods.setError(field === "materia_id" ? "materia" : field, err);
  };

  const onAdd = async (values) => {
    if (!values.materia || !values.grado_origen_id) return;
    methods.clearErrors();
    const res = await createPendiente({
      inscripcionId: inscripcion.id,
      seccionId: seccion.id,
      materia_id: values.materia.id,
      grado_origen_id: Number(values.grado_origen_id),
      observaciones: values.observaciones.trim() || undefined,
      setError: mapSetError,
    });
    if (!res.error) {
      methods.reset({ materia: null, grado_origen_id: values.grado_origen_id, observaciones: "" });
    }
  };

  return (
    <>
      <DialogTitle id="materias-pendientes-title">Materias pendientes · {nombre}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {activas.length > 2 && (
            <Alert severity="warning">
              Este estudiante acumula {activas.length} materias pendientes activas (el límite orientativo es 2).
            </Alert>
          )}

          {pendientes.length === 0 ? (
            <Typography variant="body2" color="textSecondary" sx={{ py: 1 }}>
              No tiene materias pendientes registradas en esta inscripción.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {pendientes.map((item) => {
                const meta = ESTADO_PENDIENTE_META[item.estado] ?? { label: item.estado, color: "default" };
                return (
                  <Box
                    key={item.id}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      p: 1.5,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                      bgcolor: "background.surface",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {item.materia?.nombre ?? `Materia #${item.materia_id}`}
                        </Typography>
                        <Chip label={meta.label} color={meta.color} size="small" />
                      </Stack>
                      <Typography variant="caption" color="textSecondary">
                        Origen: {item.grado_origen?.nombre ?? `Grado #${item.grado_origen_id}`}
                        {item.observaciones ? ` · ${item.observaciones}` : ""}
                      </Typography>
                    </Box>

                    {!periodoCerrado && (
                      <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
                        {canUpdate && item.estado !== "aprobada" && (
                          <Tooltip title="Marcar aprobada">
                            <span>
                              <IconButton
                                size="small"
                                color="success"
                                disabled={busy}
                                aria-label={`Aprobar ${item.materia?.nombre ?? "materia"}`}
                                onClick={() =>
                                  updatePendiente({
                                    id: item.id,
                                    inscripcionId: inscripcion.id,
                                    seccionId: seccion.id,
                                    estado: "aprobada",
                                  })
                                }
                              >
                                <CheckCircleOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        {canUpdate && item.estado !== "reprobada" && (
                          <Tooltip title="Marcar reprobada">
                            <span>
                              <IconButton
                                size="small"
                                color="warning"
                                disabled={busy}
                                aria-label={`Reprobar ${item.materia?.nombre ?? "materia"}`}
                                onClick={() =>
                                  updatePendiente({
                                    id: item.id,
                                    inscripcionId: inscripcion.id,
                                    seccionId: seccion.id,
                                    estado: "reprobada",
                                  })
                                }
                              >
                                <HighlightOffOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        {canDestroy && (
                          <Tooltip title="Eliminar">
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={busy}
                                aria-label={`Eliminar ${item.materia?.nombre ?? "materia"}`}
                                onClick={() =>
                                  deletePendiente({
                                    id: item.id,
                                    inscripcionId: inscripcion.id,
                                    seccionId: seccion.id,
                                  })
                                }
                              >
                                <DeleteOutlineOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                      </Stack>
                    )}
                  </Box>
                );
              })}
            </Stack>
          )}

          {canCreate && !periodoCerrado && (
            <>
              <Divider />
              <FormProvider {...methods}>
                <Box component="form" onSubmit={methods.handleSubmit(onAdd)} noValidate>
                  <Stack spacing={1.5}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Registrar materia pendiente
                    </Typography>

                    <Controller
                      name="materia"
                      control={methods.control}
                      rules={{ required: "Selecciona una materia." }}
                      render={({ field, fieldState }) => (
                        <Autocomplete
                          options={materiasDisponibles}
                          value={field.value}
                          onChange={(_e, val) => field.onChange(val)}
                          getOptionLabel={(opt) => `${opt.codigo} · ${opt.nombre}`}
                          isOptionEqualToValue={(a, b) => a.id === b.id}
                          noOptionsText="No hay más materias disponibles"
                          size="small"
                          disabled={busy}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              label="Materia"
                              required
                              error={Boolean(fieldState.error)}
                              helperText={fieldState.error?.message}
                            />
                          )}
                        />
                      )}
                    />

                    <InputHook
                      name="grado_origen_id"
                      select
                      label="Año de origen"
                      size="small"
                      fullWidth
                      required
                      disabled={busy}
                      rules={{ required: "Selecciona el año de origen." }}
                    >
                      {gradosPlan.map((g) => (
                        <MenuItem key={g.id} value={String(g.id)}>
                          {g.nombre}
                        </MenuItem>
                      ))}
                    </InputHook>

                    <InputHook
                      name="observaciones"
                      size="small"
                      label="Observaciones (opcional)"
                      disabled={busy}
                      fullWidth
                    />

                    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                      <Button
                        type="submit"
                        variant="outlined"
                        size="small"
                        loading={creating}
                        disabled={!materia || !gradoOrigenId || busy}
                      >
                        Agregar pendiente
                      </Button>
                    </Box>
                  </Stack>
                </Box>
              </FormProvider>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Cerrar
        </Button>
      </DialogActions>
    </>
  );
}

/**
 * Diálogo de materias pendientes (Media Técnica) para una inscripción.
 */
export default function MateriasPendientesDialog({ open, seccion, inscripcion, canCreate, canUpdate, canDestroy, periodoCerrado, onClose }) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      aria-labelledby="materias-pendientes-title"
      maxWidth="sm"
      fullWidth
    >
      {open && inscripcion && (
        <MateriasPendientesContent
          key={`${inscripcion.id}-${inscripcion.materias_pendientes?.length ?? 0}`}
          seccion={seccion}
          inscripcion={inscripcion}
          canCreate={canCreate}
          canUpdate={canUpdate}
          canDestroy={canDestroy}
          periodoCerrado={periodoCerrado}
          onClose={onClose}
        />
      )}
    </ResponsiveDialog>
  );
}
