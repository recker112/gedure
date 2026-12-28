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

export default function ConvocatoriasPage() {
  useTitleHook("Convocatorias de preselección");

  return (
    <Box>
      <SectionLabel>Preselección</SectionLabel>
      <Typography variant="h4" component="h1">
        Convocatorias
      </Typography>
      <Divider sx={{ my: 3, borderColor: "text.primary" }} />
      <Typography color="textSecondary">
        Gestión de convocatorias y cupos en preparación.
      </Typography>
    </Box>
  );
}
