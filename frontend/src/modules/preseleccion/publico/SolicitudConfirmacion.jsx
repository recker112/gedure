/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Tarjeta de confirmación mostrada tras registrar una solicitud de preselección.
 */
export default function SolicitudConfirmacion({ confirmation, onReset }) {
  const handleCopyCode = async () => {
    if (!confirmation?.codigo) return;
    try {
      await navigator.clipboard?.writeText(confirmation.codigo);
      notify.success("Código copiado al portapapeles.");
    } catch {
      notify.info(`Código de seguimiento: ${confirmation.codigo}`);
    }
  };

  return (
    <Box
      role="status"
      sx={{
        p: { xs: 3, md: 4 },
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderLeft: 4,
        borderLeftColor: "success.main",
        borderRadius: 1,
      }}
    >
      <SectionLabel>Solicitud registrada</SectionLabel>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
        {confirmation.msg}
      </Typography>

      {confirmation.codigo && (
        <Box
          sx={{
            my: 3,
            p: 2.5,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.default",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
              Tu código de seguimiento
            </Typography>
            <Typography variant="h4" component="p" sx={{ fontWeight: 700, letterSpacing: "0.04em" }}>
              {confirmation.codigo}
            </Typography>
          </Box>
          <Button variant="outlined" startIcon={<ContentCopyOutlinedIcon />} onClick={handleCopyCode}>
            Copiar código
          </Button>
        </Box>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        <Button
          component={Link}
          to={
            confirmation.codigo
              ? `/preseleccion/consultar?codigo=${encodeURIComponent(confirmation.codigo)}`
              : "/preseleccion/consultar"
          }
          variant="contained"
        >
          Consultar estado
        </Button>
        <Button variant="outlined" onClick={onReset}>
          Registrar otra solicitud
        </Button>
      </Stack>
    </Box>
  );
}
