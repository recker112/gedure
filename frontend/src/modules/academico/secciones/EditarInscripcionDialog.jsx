/**
 * RHF
 */
import { Controller, FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { useGetSeccionesQuery, useUpdateInscripcionMutation } from "../academicoApi";
import { formatSeccionTitulo } from "../academicoLabels";

function EditarInscripcionForm({ seccion, inscripcion, onClose }) {
  const { data: seccionesPeriodo = [] } = useGetSeccionesQuery(
    { periodo_escolar_id: seccion.periodo_escolar_id },
    { skip: !seccion?.periodo_escolar_id },
  );

  const methods = useForm({
    defaultValues: {
      seccion_id: String(inscripcion.seccion_id),
      estado: inscripcion.estado ?? "activa",
      numero_lista: inscripcion.numero_lista ?? "",
      observaciones: inscripcion.observaciones ?? "",
    },
  });

  const { control, handleSubmit } = methods;
  const [updateInscripcion, { isLoading: saving }] = useUpdateInscripcionMutation();

  const onSubmit = async (values) => {
    const numLista = values.numero_lista === "" ? null : Number.parseInt(values.numero_lista, 10);
    const body = {
      seccion_id: Number(values.seccion_id),
      estado: values.estado,
      numero_lista: Number.isNaN(numLista) ? null : numLista,
      observaciones: values.observaciones.trim() || null,
    };

    const res = await updateInscripcion({
      id: inscripcion.id,
      seccionId: seccion.id,
      ...body,
    });
    if (!res.error) onClose();
  };

  const nombre = inscripcion.estudiante
    ? `${inscripcion.estudiante.apellidos}, ${inscripcion.estudiante.nombres}`
    : `Estudiante #${inscripcion.estudiante_id}`;

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle id="editar-inscripcion-title">Gestionar inscripción · {nombre}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <Controller
              name="seccion_id"
              control={control}
              render={({ field }) => (
                <FormControl size="small" fullWidth disabled={saving}>
                  <InputLabel id="inscripcion-seccion-label">Sección (mismo periodo)</InputLabel>
                  <Select {...field} labelId="inscripcion-seccion-label" label="Sección (mismo periodo)">
                    {seccionesPeriodo.map((s) => (
                      <MenuItem key={s.id} value={String(s.id)}>
                        {formatSeccionTitulo(s)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Controller
                name="estado"
                control={control}
                render={({ field }) => (
                  <FormControl size="small" fullWidth disabled={saving}>
                    <InputLabel id="inscripcion-estado-label">Estado</InputLabel>
                    <Select {...field} labelId="inscripcion-estado-label" label="Estado">
                      <MenuItem value="activa">Activa</MenuItem>
                      <MenuItem value="retirada">Retirada</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />

              <InputHook
                name="numero_lista"
                label="N.º de lista"
                type="number"
                size="small"
                fullWidth
                disabled={saving}
                slotProps={{ htmlInput: { min: 1, max: 999 } }}
              />
            </Stack>

            <InputHook
              name="observaciones"
              label="Observaciones (opcional)"
              size="small"
              fullWidth
              multiline
              minRows={2}
              disabled={saving}
              rules={{ maxLength: { value: 255, message: "Máximo 255 caracteres" } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={saving}>
            Guardar cambios
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}

/**
 * Diálogo para trasladar una inscripción a otra sección del mismo periodo,
 * retirar al estudiante o editar su número de lista y observaciones.
 */
export default function EditarInscripcionDialog({ open, seccion, inscripcion, onClose }) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      aria-labelledby="editar-inscripcion-title"
      maxWidth="sm"
      fullWidth
    >
      {open && inscripcion && (
        <EditarInscripcionForm key={inscripcion.id} seccion={seccion} inscripcion={inscripcion} onClose={onClose} />
      )}
    </ResponsiveDialog>
  );
}
