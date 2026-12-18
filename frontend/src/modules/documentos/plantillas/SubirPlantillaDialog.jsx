/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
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
export default function SubirPlantillaDialog({ plantilla, loading = false, onSubmit, onClose }) {
  const [archivo, setArchivo] = useState(null);

  const handleClose = () => {
    if (loading) return;
    setArchivo(null);
    onClose?.();
  };

  const handleSubmit = async () => {
    if (!archivo) return;
    await onSubmit?.(archivo);
    setArchivo(null);
  };

  return (
    <ResponsiveDialog
      open={Boolean(plantilla)}
      onClose={loading ? undefined : handleClose}
      aria-labelledby="subir-plantilla-dialog-title"
      maxWidth="sm"
      fullWidth
    >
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

          <FileDropField
            value={archivo}
            onChange={setArchivo}
            accept=".docx"
            extensions={[".docx"]}
            maxSizeBytes={5 * 1024 * 1024}
            label="Arrastra tu archivo .docx aquí o selecciónalo"
            helperText="Solo archivos Word (.docx). Máximo 5 MB."
            disabled={loading}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={!archivo} loading={loading}>
          Subir plantilla
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
