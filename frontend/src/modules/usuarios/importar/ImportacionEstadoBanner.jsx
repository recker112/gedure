/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";

/**
 * Module
 */
import { isEstadoEnProceso } from "./importarMeta";

/**
 * Banners de estado para una importación mientras está en proceso
 * (`validando` / `aplicando`), si falló (`fallida`), si fue descartada o al
 * completarse.
 */
export default function ImportacionEstadoBanner({
  estado,
  error,
  fallidas = 0,
  isDiscarding,
  onDiscard,
}) {
  const [discardOpen, setDiscardOpen] = useState(false);

  const handleConfirmDiscard = async () => {
    const ok = await onDiscard();
    if (ok) setDiscardOpen(false);
  };

  if (isEstadoEnProceso(estado)) {
    return (
      <Box
        role="status"
        sx={{
          p: 2.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.paper",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {estado === "validando" ? "Validando el archivo..." : "Aplicando la importación..."}
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
          {estado === "validando"
            ? "Estamos revisando las cabeceras y cada fila del archivo. Esta pantalla se actualiza automáticamente."
            : "Estamos creando y actualizando los registros aprobados. Esta pantalla se actualiza automáticamente."}
        </Typography>
        <LinearProgress sx={{ mt: 2 }} />
      </Box>
    );
  }

  if (estado === "fallida") {
    return (
      <>
        <Stack spacing={2}>
          <Alert severity="error">
            {error || "No se pudo procesar el archivo de importación."}
          </Alert>
          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlinedIcon />}
              disabled={isDiscarding}
              onClick={() => setDiscardOpen(true)}
            >
              Descartar
            </Button>
          </Stack>
        </Stack>

        <ConfirmDialog
          open={discardOpen}
          title="Descartar importación"
          text="Se eliminará el archivo subido y esta importación quedará descartada. No se modificará ningún usuario ni estudiante."
          confirmLabel="Descartar"
          color="error"
          loading={isDiscarding}
          onConfirm={handleConfirmDiscard}
          onClose={() => setDiscardOpen(false)}
        />
      </>
    );
  }

  if (estado === "descartada") {
    return (
      <Alert severity="info">
        Esta importación fue descartada y su archivo se eliminó del servidor.
      </Alert>
    );
  }

  if (estado === "completada") {
    return (
      <Alert severity={fallidas > 0 ? "warning" : "success"} sx={{ mb: 2.5 }}>
        {fallidas > 0
          ? `Importación completada con ${fallidas} ${fallidas === 1 ? "fila fallida" : "filas fallidas"}. Puedes descargar el CSV de errores para revisarlas.`
          : "Importación completada correctamente."}
      </Alert>
    );
  }

  return null;
}
