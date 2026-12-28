/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import useTitleHook from "../../../hooks/utils/useTitleHook";

export default function SolicitudesPage() {
  useTitleHook("Solicitudes de preselección");

  return (
    <Box>
      <SectionLabel>Preselección</SectionLabel>
      <Typography variant="h4" component="h1">
        Solicitudes
      </Typography>
      <Divider sx={{ my: 3, borderColor: "text.primary" }} />
      <Typography color="textSecondary">
        Bandeja administrativa de solicitudes en preparación.
      </Typography>
    </Box>
  );
}
