/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useNavigate } from "react-router-dom";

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
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Modules
 */
import { useGetUsuariosQuery } from "../../usuarios/usuariosApi";
import { useDeleteSeccionMutation, useUpdateSeccionMutation } from "../academicoApi";

/**
 * Pestaña de configuración y datos de la sección (letra, código, capacidad,
 * profesor guía, estado activa/inactiva y eliminación segura).
 */
export default function SeccionDatosTab({ seccion }) {
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const can = useCanAccess();
  const canUpdate = can({ permission: "academico.seccion.update" });
  const canDestroy = can({ permission: "academico.seccion.destroy" });
  const canUsuarios = can({ permission: "usuarios.show" });
  const periodoCerrado = seccion.periodo_escolar?.estado === "cerrado";
  const editable = canUpdate && !periodoCerrado;

  const currentGuia = seccion.docente_guia
    ? { id: seccion.docente_guia.id, name: seccion.docente_guia.name, username: seccion.docente_guia.username }
    : null;

  const methods = useForm({
    defaultValues: {
      letra: seccion.letra ?? "",
      codigo: seccion.codigo ?? "",
      capacidad: seccion.capacidad ?? "",
      docente_guia: currentGuia,
      activa: Boolean(seccion.activa),
    },
  });

  const { control, handleSubmit, setError } = methods;

  const { data: profesoresData } = useGetUsuariosQuery(
    { rol: "profesor", estado: "activos", per_page: 100 },
    { skip: !editable || !canUsuarios },
  );
  const profesores = profesoresData?.items ?? [];
  const profesorOptions = currentGuia && !profesores.some((p) => p.id === currentGuia.id)
    ? [currentGuia, ...profesores]
    : profesores;

  const [updateSeccion, { isLoading: saving }] = useUpdateSeccionMutation();
  const [deleteSeccion, { isLoading: deleting }] = useDeleteSeccionMutation();

  const onSubmit = async (values) => {
    const capacidad = values.capacidad === "" || values.capacidad === null ? null : Number.parseInt(values.capacidad, 10);
    await updateSeccion({
      id: seccion.id,
      body: {
        letra: values.letra.trim().toUpperCase(),
        codigo: values.codigo.trim() ? values.codigo.trim().toUpperCase() : null,
        capacidad: Number.isNaN(capacidad) ? null : capacidad,
        docente_guia_id: values.docente_guia?.id ?? null,
        activa: Boolean(values.activa),
      },
      setError,
    });
  };

  const handleDelete = async () => {
    const res = await deleteSeccion(seccion.id);
    if (!res.error) {
      setConfirmDelete(false);
      navigate("/gedure/academico/secciones", { replace: true });
    }
  };

  return (
    <Stack spacing={3} sx={{ maxWidth: 640 }}>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2.5}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <InputHook
                name="letra"
                label="Letra"
                size="small"
                fullWidth
                disabled={!editable || saving}
                rules={{
                  required: "Indica la letra",
                  maxLength: { value: 10, message: "Máximo 10 caracteres" },
                }}
              />
              <InputHook
                name="codigo"
                label="Código (para importación)"
                placeholder="Ej. 3A-TEL"
                size="small"
                fullWidth
                disabled={!editable || saving}
                rules={{ maxLength: { value: 30, message: "Máximo 30 caracteres" } }}
              />
            </Stack>

            <InputHook
              name="capacidad"
              label="Capacidad orientativa"
              type="number"
              size="small"
              fullWidth
              disabled={!editable || saving}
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
                    options={profesorOptions}
                    value={field.value}
                    onChange={(_e, val) => field.onChange(val)}
                    getOptionLabel={(opt) => `${opt.name} (${opt.username})`}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText="No hay profesores activos"
                    size="small"
                    disabled={!editable || saving}
                    renderInput={(params) => (
                      <TextField {...params} label="Profesor guía" placeholder="Sin profesor guía" />
                    )}
                  />
                )}
              />
            )}

            <Controller
              name="activa"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={!editable || saving}
                    />
                  }
                  label="Sección activa (admite nuevas inscripciones)"
                />
              )}
            />

            {editable && (
              <Box>
                <Button type="submit" variant="contained" size="small" loading={saving}>
                  Guardar datos
                </Button>
              </Box>
            )}
          </Stack>
        </Box>
      </FormProvider>

      {canDestroy && !periodoCerrado && (
        <>
          <Divider />
          <Stack spacing={1}>
            <Typography variant="subtitle2" color="error" sx={{ fontWeight: 700 }}>
              Zona de peligro
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Solo se puede eliminar una sección que no tenga inscripciones ni profesores asignados.
            </Typography>
            <Box>
              <Button
                variant="outlined"
                color="error"
                size="small"
                startIcon={<DeleteOutlineOutlinedIcon />}
                onClick={() => setConfirmDelete(true)}
              >
                Eliminar sección
              </Button>
            </Box>
          </Stack>
        </>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar esta sección?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        confirmColor="error"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </Stack>
  );
}
