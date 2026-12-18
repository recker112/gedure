/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Catálogo de marcadores `${...}` soportados por la plantilla seleccionada, con
 * copia rápida al portapapeles e indicador de variables detectadas/desconocidas.
 */
export default function MarcadoresDialog({ plantilla, onClose }) {
  const detectadas = new Set(plantilla?.variables_detectadas ?? []);
  const desconocidas = plantilla?.variables_desconocidas ?? [];
  const grupos = plantilla?.marcadores_disponibles ?? [];

  const handleCopy = async (token) => {
    try {
      await navigator.clipboard?.writeText(token);
      notify.success(`Marcador ${token} copiado`);
    } catch {
      notify.warning("No se pudo copiar automáticamente al portapapeles.");
    }
  };

  return (
    <ResponsiveDialog
      open={Boolean(plantilla)}
      onClose={onClose}
      variant="fullScreen"
      maxWidth="md"
      fullWidth
      aria-labelledby="marcadores-dialog-title"
    >
      <DialogTitle
        id="marcadores-dialog-title"
        sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}
      >
        <Typography component="span" variant="h6" sx={{ fontWeight: 700 }}>
          {plantilla ? `Marcadores · ${plantilla.nombre}` : "Marcadores"}
        </Typography>
        <IconButton onClick={onClose} aria-label="Cerrar marcadores" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          {desconocidas.length > 0 && (
            <Alert severity="warning">
              La plantilla actual contiene marcadores que no coinciden con el catálogo admitido para este documento:{" "}
              <strong>{desconocidas.map((v) => `\${${v}}`).join(", ")}</strong>. Revisa la ortografía para evitar que
              queden sin reemplazar.
            </Alert>
          )}

          <Typography variant="body2" color="textSecondary">
            Copia y pega cualquier marcador dentro de tu archivo Word (.docx). Los marcadores que no incluyas en el
            documento se ignoran sin interrumpir la generación.
          </Typography>

          {grupos.map((grupo) => (
            <Box key={grupo.grupo}>
              <SectionLabel sx={{ mb: 1 }}>{grupo.grupo}</SectionLabel>
              <Box
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1.5,
                  bgcolor: "background.surface",
                  overflow: "hidden",
                }}
              >
                {grupo.marcadores.map((item, idx) => {
                  const token = `\${${item.clave}}`;
                  const presente = detectadas.has(item.clave);
                  return (
                    <Stack
                      key={item.clave}
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      sx={{
                        px: 2,
                        py: 1.25,
                        alignItems: { sm: "center" },
                        justifyContent: "space-between",
                        borderTop: idx === 0 ? 0 : 1,
                        borderColor: "divider",
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="body2"
                          component="code"
                          sx={{ fontFamily: "monospace", fontWeight: 600 }}
                        >
                          {token}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                          {item.descripcion}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                        {presente && <Chip size="small" color="success" variant="outlined" label="En plantilla" />}
                        <IconButton
                          size="small"
                          aria-label={`Copiar ${token}`}
                          onClick={() => handleCopy(token)}
                        >
                          <ContentCopyOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>
                  );
                })}
              </Box>
            </Box>
          ))}
        </Stack>
      </DialogContent>
    </ResponsiveDialog>
  );
}
