/**
 * React
 */
import { useEffect } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";

/**
 * Module
 */
import { useCreatePeriodoMutation, useUpdatePeriodoMutation } from "../academicoApi";

const PANEL_TITLE_ID = "periodo-panel-title";

/**
 * Panel lateral para crear un periodo escolar en borrador (con sus 3 lapsos)
 * o editar nombre y fechas de un periodo existente.
 */
export default function PeriodoPanel({ open, periodo = null, onClose }) {
  const isEditing = Boolean(periodo);

  const methods = useForm({
    defaultValues: {
      nombre: "",
      fecha_inicio: "",
      fecha_fin: "",
    },
  });

  const { reset, handleSubmit, setError, getValues } = methods;

  const [createPeriodo, { isLoading: creating }] = useCreatePeriodoMutation();
  const [updatePeriodo, { isLoading: updating }] = useUpdatePeriodoMutation();
  const loading = creating || updating;

  useEffect(() => {
    if (!open) return;
    reset({
      nombre: periodo?.nombre ?? "",
      fecha_inicio: periodo?.fecha_inicio ?? "",
      fecha_fin: periodo?.fecha_fin ?? "",
    });
  }, [open, periodo, reset]);

  const onSubmit = async (values) => {
    const body = {
      nombre: values.nombre.trim(),
      fecha_inicio: values.fecha_inicio,
      fecha_fin: values.fecha_fin,
    };

    const res = isEditing
      ? await updatePeriodo({ id: periodo.id, body, setError })
      : await createPeriodo({ body, setError });

    if (!res.error) onClose();
  };

  return (
    <ResponsivePanel open={open} onClose={loading ? undefined : onClose} labelledBy={PANEL_TITLE_ID} width={480}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
        <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }}>
          {isEditing ? "Editar periodo escolar" : "Nuevo periodo escolar"}
        </Typography>
        <IconButton onClick={onClose} disabled={loading} aria-label="Cerrar panel">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <FormProvider {...methods}>
        <Box
          component="form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
        >
          <Stack spacing={2.5} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
            <Typography variant="body2" color="textSecondary">
              {isEditing
                ? "Las fechas del periodo deben abarcar todos sus lapsos. El ciclo de vida sigue siendo manual."
                : "El periodo nacerá en borrador con sus 3 lapsos creados automáticamente dentro del rango elegido."}
            </Typography>

            <InputHook
              name="nombre"
              label="Nombre del periodo"
              placeholder="Ej. 2026-2027"
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica el nombre del periodo",
                maxLength: { value: 30, message: "Máximo 30 caracteres" },
              }}
            />

            <DateHook
              name="fecha_inicio"
              label="Fecha de inicio"
              size="small"
              fullWidth
              disabled={loading}
              rules={{ required: "Indica la fecha de inicio" }}
            />

            <DateHook
              name="fecha_fin"
              label="Fecha de fin"
              size="small"
              fullWidth
              disabled={loading}
              rules={{
                required: "Indica la fecha de fin",
                validate: (val) => {
                  const inicio = getValues("fecha_inicio");
                  return !inicio || val > inicio || "La fecha de fin debe ser posterior a la de inicio";
                },
              }}
            />
          </Stack>

          <Divider />
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
            <Button color="inherit" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={loading}>
              {isEditing ? "Guardar cambios" : "Crear periodo"}
            </Button>
          </Stack>
        </Box>
      </FormProvider>
    </ResponsivePanel>
  );
}
