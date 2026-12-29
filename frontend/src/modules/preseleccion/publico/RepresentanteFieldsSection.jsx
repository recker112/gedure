/**
 * MUI
 */
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import { PARENTESCO_OPTIONS, SEXO_OPTIONS } from "../preseleccionLabels";

/**
 * Bloque de campos del representante (Paso 3) del formulario público de preselección.
 */
export default function RepresentanteFieldsSection() {
  return (
    <Box>
      <SectionLabel>Paso 3</SectionLabel>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
        Datos del representante
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 5 }}>
          <InputHook
            name="representante_cedula"
            label="Cédula del representante"
            fullWidth
            placeholder="Ej. V-12345678"
            rules={{ required: "Ingresa la cédula del representante." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 7 }}>
          <InputHook
            name="representante_nombre"
            label="Nombre completo del representante"
            fullWidth
            rules={{ required: "Ingresa el nombre completo del representante." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook
            name="representante_email"
            label="Correo electrónico"
            type="email"
            fullWidth
            rules={{ required: "Ingresa un correo electrónico válido." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook
            name="representante_telefono"
            label="Teléfono de contacto"
            type="tel"
            placeholder="0412-1234567"
            fullWidth
            rules={{ required: "Ingresa un teléfono de contacto." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook
            select
            name="parentesco"
            label="Parentesco con el aspirante"
            fullWidth
            rules={{ required: "Selecciona el parentesco." }}
          >
            {PARENTESCO_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </InputHook>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook select name="representante_sexo" label="Sexo del representante" fullWidth>
            <MenuItem value="">Sin especificar</MenuItem>
            {SEXO_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </InputHook>
        </Grid>
        <Grid size={12}>
          <InputHook
            name="representante_direccion"
            label="Dirección del representante (si es distinta)"
            fullWidth
          />
        </Grid>
      </Grid>
    </Box>
  );
}
