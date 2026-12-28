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
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";

/**
 * Panel de opciones y acciones de confirmación para una importación en estado
 * `validada`: opciones de actualización/activación, descarga de errores,
 * descarte con confirmación y botón de confirmar importación.
 */
export default function ImportacionPreviewActions({
  validas,
  hasDownloadableErrors,
  isConfirming,
  isDiscarding,
  isDownloadingErrors,
  onConfirm,
  onDiscard,
  onDownloadErrors,
}) {
  const [actualizarExistentes, setActualizarExistentes] = useState(false);
  const [enviarActivacion, setEnviarActivacion] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const busy = isConfirming || isDiscarding;

  const handleConfirm = () => {
    onConfirm({
      actualizar_existentes: actualizarExistentes,
      enviar_activacion: enviarActivacion,
    });
  };

  const handleConfirmDiscard = async () => {
    const ok = await onDiscard();
    if (ok) setDiscardOpen(false);
  };

  return (
    <>
      <Box
        sx={{
          mt: 3,
          p: 2.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.paper",
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.25 }}>
          Opciones antes de confirmar
        </Typography>

        <Stack spacing={1}>
          <Box>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={actualizarExistentes}
                  onChange={(event) => setActualizarExistentes(event.target.checked)}
                  disabled={busy}
                />
              }
              label="Actualizar registros existentes"
            />
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", pl: 3.5 }}>
              Si una cédula ya existe, actualiza sus datos con los del archivo. Sin marcar, solo se
              agregan roles o vínculos faltantes.
            </Typography>
          </Box>

          <Box>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={enviarActivacion}
                  onChange={(event) => setEnviarActivacion(event.target.checked)}
                  disabled={busy}
                />
              }
              label="Enviar enlace de activación a las cuentas nuevas"
            />
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", pl: 3.5 }}>
              Envía un correo a cada persona nueva para que elija su contraseña.
            </Typography>
          </Box>
        </Stack>

        {validas === 0 && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            No hay filas válidas para importar. Corrige el archivo y vuelve a subirlo.
          </Alert>
        )}

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.25}
          sx={{
            mt: 2.5,
            pt: 2,
            borderTop: 1,
            borderColor: "divider",
            justifyContent: "space-between",
            alignItems: { sm: "center" },
          }}
        >
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            {hasDownloadableErrors && (
              <Button
                type="button"
                variant="outlined"
                size="small"
                startIcon={<FileDownloadOutlinedIcon />}
                loading={isDownloadingErrors}
                disabled={busy}
                onClick={onDownloadErrors}
              >
                Descargar errores
              </Button>
            )}
            <Button
              type="button"
              variant="outlined"
              color="error"
              size="small"
              startIcon={<DeleteOutlinedIcon />}
              disabled={busy}
              onClick={() => setDiscardOpen(true)}
            >
              Descartar
            </Button>
          </Stack>

          <Button
            type="button"
            variant="contained"
            startIcon={<CheckCircleOutlinedIcon />}
            loading={isConfirming}
            disabled={validas === 0 || busy}
            onClick={handleConfirm}
          >
            {`Confirmar importación (${validas} ${validas === 1 ? "fila" : "filas"})`}
          </Button>
        </Stack>
      </Box>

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
