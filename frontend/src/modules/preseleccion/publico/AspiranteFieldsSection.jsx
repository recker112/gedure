/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  CONDICION_VIVIENDA_OPTIONS,
  LATERALIDAD_OPTIONS,
  NACIONALIDAD_OPTIONS,
  SECTOR_OPTIONS,
  SEXO_OPTIONS,
  TIPO_VIVIENDA_OPTIONS,
  ZONA_OPTIONS,
} from "../preseleccionLabels";

/**
 * Bloque de campos del aspirante (Paso 2) del formulario público de preselección.
 */
export default function AspiranteFieldsSection({ requiereCedula, nacionalidadValue }) {
  const [showExtras, setShowExtras] = useState(false);

  return (
    <Box>
      <SectionLabel>Paso 2</SectionLabel>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2 }}>
        Datos del aspirante
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <InputHook select name="aspirante_nacionalidad" label="Nacionalidad" fullWidth rules={{ required: "Obligatorio." }}>
            {NACIONALIDAD_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </InputHook>
        </Grid>
        <Grid size={{ xs: 12, sm: 8 }}>
          <InputHook
            name="aspirante_cedula"
            label="Cédula o cédula escolar del aspirante"
            fullWidth
            placeholder="Ej. V-32123456"
            helperText={
              requiereCedula
                ? "Obligatoria para Educación Media Técnica."
                : "Opcional en Primaria si aún no tiene cédula escolar asignada."
            }
            rules={
              requiereCedula
                ? { required: "La cédula del aspirante es obligatoria para Educación Media Técnica." }
                : undefined
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook
            name="aspirante_nombres"
            label="Nombres del aspirante"
            fullWidth
            rules={{ required: "Ingresa los nombres del aspirante." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook
            name="aspirante_apellidos"
            label="Apellidos del aspirante"
            fullWidth
            rules={{ required: "Ingresa los apellidos del aspirante." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <DateHook
            name="aspirante_fecha_nacimiento"
            label="Fecha de nacimiento"
            disableFuture
            fullWidth
            rules={{ required: "Indica la fecha de nacimiento." }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <InputHook select name="aspirante_sexo" label="Sexo" fullWidth rules={{ required: "Selecciona el sexo." }}>
            {SEXO_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </InputHook>
        </Grid>
        {nacionalidadValue !== "E" && (
          <Grid size={{ xs: 12, sm: 6 }}>
            <InputHook name="aspirante_estado_nacimiento" label="Estado de nacimiento" fullWidth />
          </Grid>
        )}
        <Grid size={{ xs: 12, sm: nacionalidadValue !== "E" ? 6 : 12 }}>
          <InputHook name="aspirante_lugar_nacimiento" label="Lugar de nacimiento" fullWidth />
        </Grid>
        <Grid size={12}>
          <InputHook
            name="aspirante_direccion"
            label="Dirección de habitación"
            fullWidth
            placeholder="Calle, sector, número de casa o apartamento"
          />
        </Grid>
      </Grid>

      <Button
        type="button"
        variant="text"
        size="small"
        onClick={() => setShowExtras((prev) => !prev)}
        endIcon={showExtras ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        sx={{ mt: 2 }}
      >
        {showExtras
          ? "Ocultar datos complementarios y procedencia académica"
          : "Mostrar datos complementarios y procedencia académica"}
      </Button>

      <Collapse in={showExtras}>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InputHook name="plantel_procedencia" label="Plantel de procedencia" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InputHook name="ultimo_grado_cursado" label="Último grado o año cursado" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <InputHook select name="aspirante_lateralidad" label="Lateralidad" fullWidth>
              <MenuItem value="">Sin especificar</MenuItem>
              {LATERALIDAD_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </InputHook>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <InputHook select name="aspirante_sector" label="Sector" fullWidth>
              <MenuItem value="">Sin especificar</MenuItem>
              {SECTOR_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </InputHook>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <InputHook select name="aspirante_zona" label="Zona" fullWidth>
              <MenuItem value="">Sin especificar</MenuItem>
              {ZONA_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </InputHook>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InputHook select name="aspirante_tipo_vivienda" label="Tipo de vivienda" fullWidth>
              <MenuItem value="">Sin especificar</MenuItem>
              {TIPO_VIVIENDA_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </InputHook>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InputHook select name="aspirante_condicion_vivienda" label="Condición de vivienda" fullWidth>
              <MenuItem value="">Sin especificar</MenuItem>
              {CONDICION_VIVIENDA_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </InputHook>
          </Grid>
          <Grid size={12}>
            <InputHook
              name="observaciones_postulante"
              label="Observaciones adicionales"
              multiline
              minRows={3}
              fullWidth
            />
          </Grid>
        </Grid>
      </Collapse>
    </Box>
  );
}
