/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Barra inferior fija compartida para fichas y tablas cuando hay cambios sin
 * guardar en un borrador pendiente.
 */
export default function SaveBar({ dirty, saving, onDiscard, onSave }) {
  if (!dirty) return null;

  return (
    <Box
      role="region"
      aria-label="Cambios pendientes"
      sx={{
        px: 3,
        py: 1.5,
        borderTop: 1,
        borderColor: "text.primary",
        bgcolor: "background.paper",
        flexShrink: 0,
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
          Tienes cambios sin guardar
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="text" color="inherit" disabled={saving} onClick={onDiscard}>
            Descartar
          </Button>
          <Button size="small" variant="contained" disabled={saving} onClick={onSave}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
