/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import FileDropField from "../../../components/form/FileDropField";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Diálogo para cargar o reemplazar el archivo `.docx` oficial de una plantilla.
 */
export default function SubirPlantillaDialog({ open, plantilla, loading = false, onSubmit, onClose }) {
  const methods = useForm({ defaultValues: { archivo: null } });
  const archivo = useWatch({ control: methods.control, name: "archivo" });

  const handleClose = () => {
    if (loading) return;
    methods.reset({ archivo: null });
    onClose?.();
  };

  const onValid = async (values) => {
    if (!values.archivo) return;
    methods.clearErrors();
    const ok = await onSubmit?.(values.archivo, methods.setError);
    if (ok !== false) methods.reset({ archivo: null });
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={loading ? undefined : handleClose}
      aria-labelledby="subir-plantilla-dialog-title"
      maxWidth="sm"
      fullWidth
    >
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
          <DialogTitle id="subir-plantilla-dialog-title">Subir plantilla Word</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Typography variant="body2" color="textSecondary">
                {plantilla ? (
                  <>
                    Reemplaza la plantilla de <strong>{plantilla.nombre}</strong> por el formato oficial en Word. Al subirla
                    validaremos sus marcadores automáticamente.
                  </>
                ) : null}
              </Typography>

              <Controller
                name="archivo"
                control={methods.control}
                rules={{ required: "Selecciona un archivo .docx." }}
                render={({ field, fieldState }) => (
                  <FileDropField
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    accept=".docx"
                    extensions={[".docx"]}
                    maxSizeBytes={5 * 1024 * 1024}
                    label="Arrastra tu archivo .docx aquí o selecciónalo"
                    helperText="Solo archivos Word (.docx). Máximo 5 MB."
                    disabled={loading}
                  />
                )}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button color="inherit" onClick={handleClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={!archivo} loading={loading}>
              Subir plantilla
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </ResponsiveDialog>
  );
}
