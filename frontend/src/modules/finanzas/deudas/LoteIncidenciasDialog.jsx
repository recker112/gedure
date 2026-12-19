/**
 * MUI
 */
import Alert from "@mui/material/Alert";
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
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Diálogo para consultar el error general e incidencias por estudiante de un lote.
 */
export default function LoteIncidenciasDialog({ open, lote, onClose }) {
  const incidencias = lote?.detalle_incidencias ?? [];

  return (
    <ResponsiveDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Incidencias del lote</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {lote?.descripcion && (
            <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
              {lote.descripcion}
            </Typography>
          )}

          {lote?.error && <Alert severity="error">{lote.error}</Alert>}

          {incidencias.length > 0 ? (
            <Stack spacing={1}>
              {incidencias.map((inc, idx) => (
                <Box
                  key={`${inc.estudiante_id ?? idx}-${idx}`}
                  sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface" }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {inc.estudiante || `Estudiante #${inc.estudiante_id}`}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                    {inc.motivo}
                  </Typography>
                </Box>
              ))}
            </Stack>
          ) : (
            !lote?.error && (
              <Typography variant="body2" color="textSecondary">
                Este lote no registró incidencias individuales.
              </Typography>
            )
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
