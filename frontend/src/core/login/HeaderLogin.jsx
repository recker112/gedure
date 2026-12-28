/**
 * MUI
 */
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import GedureLogo from "../../components/brand/GedureLogo";

/**
 * Cabecera de las pantallas de acceso: marca animada de Gedure ("Marbete
 * Escolar"), título (h1) y texto de apoyo.
 */
export default function HeaderLogin({ primaryText, secondaryText }) {
  return (
    <Stack spacing={1}>
      <Box sx={{ mb: 1.5, color: "text.primary" }}>
        <GedureLogo animated width={156} />
      </Box>
      {primaryText && (
        <Typography variant="h4" component="h1">
          {primaryText}
        </Typography>
      )}
      {secondaryText && <Typography color="textSecondary">{secondaryText}</Typography>}
    </Stack>
  );
}
