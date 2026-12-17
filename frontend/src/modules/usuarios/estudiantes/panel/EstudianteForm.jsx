/**
 * RHF
 */
import { useController, useFormContext, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";

/**
 * Components
 */
import { InputHook } from "../../../../components/form/inputs/InputHook";
import { REQUIRED } from "../../../../components/form/rules";
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  CONDICION_VIVIENDA_OPTIONS,
  ESTADO_ESTUDIANTE_OPTIONS,
  LATERALIDAD_OPTIONS,
  NACIONALIDAD_OPTIONS,
  SECTOR_OPTIONS,
  TIPO_VIVIENDA_OPTIONS,
  ZONA_OPTIONS,
} from "../estudianteLabels";
import { SEXO_LABELS } from "../../permisos/permissionLabels";
import {
  apellidosRules,
  direccionRules,
  estudianteCedulaRules,
  fechaNacimientoRules,
  nombresRules,
  observacionesRules,
  todayIsoDate,
} from "../../rules";

const TRI_STATE_OPTIONS = [
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
];

const SEXO_OPTIONS = [
  { value: "F", label: SEXO_LABELS.F },
  { value: "M", label: SEXO_LABELS.M },
];

function SelectField({ name, label, options, emptyLabel, required = false, disabled }) {
  const { control } = useFormContext();
  const {
    field,
    fieldState: { invalid, error },
  } = useController({
    name,
    control,
    defaultValue: "",
    rules: required ? { required: REQUIRED } : undefined,
  });

  const labelId = `estudiante-${name}-label`;

  return (
    <FormControl size="small" fullWidth error={invalid} disabled={disabled} required={required}>
      <InputLabel id={labelId}>{label}</InputLabel>
      <Select labelId={labelId} label={label} {...field} value={field.value ?? ""}>
        {emptyLabel !== undefined && <MenuItem value="">{emptyLabel}</MenuItem>}
        {options.map((opt) => (
          <MenuItem key={opt.value} value={opt.value}>
            {opt.label}
          </MenuItem>
        ))}
      </Select>
      {error && <FormHelperText>{error.message}</FormHelperText>}
    </FormControl>
  );
}

/**
 * Formulario de datos de estudiante (identificación, vivienda y otros),
 * compartido por `NuevoEstudiantePanel` y la pestaña Datos de `EstudiantePanel`.
 */
export default function EstudianteForm({ disabled = false, showEstado = false }) {
  const { control } = useFormContext();
  const nacionalidad = useWatch({ control, name: "nacionalidad" }) ?? "V";

  return (
    <Stack spacing={3}>
      <Box>
        <SectionLabel>Identificación</SectionLabel>
        <Stack spacing={2} sx={{ mt: 1.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Box sx={{ width: { sm: 160 }, flexShrink: 0 }}>
              <SelectField
                name="nacionalidad"
                label="Nacionalidad"
                options={NACIONALIDAD_OPTIONS}
                required
                disabled={disabled}
              />
            </Box>
            <InputHook
              name="cedula"
              label="Cédula o cédula escolar"
              size="small"
              fullWidth
              disabled={disabled}
              rules={estudianteCedulaRules}
              helperText="Hasta 12 dígitos (prefijo E si es extranjera)."
            />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <InputHook name="nombres" label="Nombres" size="small" fullWidth disabled={disabled} rules={nombresRules} />
            <InputHook
              name="apellidos"
              label="Apellidos"
              size="small"
              fullWidth
              disabled={disabled}
              rules={apellidosRules}
            />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <InputHook
              name="fecha_nacimiento"
              label="Fecha de nacimiento"
              type="date"
              size="small"
              fullWidth
              disabled={disabled}
              rules={fechaNacimientoRules}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayIsoDate() } }}
            />
            <SelectField name="sexo" label="Sexo" options={SEXO_OPTIONS} required disabled={disabled} />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            {nacionalidad === "V" && (
              <InputHook
                name="estado_nacimiento"
                label="Estado de nacimiento"
                size="small"
                fullWidth
                disabled={disabled}
                rules={{ maxLength: { value: 30, message: "Máximo 30 caracteres" } }}
              />
            )}
            <InputHook
              name="lugar_nacimiento"
              label="Lugar de nacimiento"
              size="small"
              fullWidth
              disabled={disabled}
              rules={{ maxLength: { value: 150, message: "Máximo 150 caracteres" } }}
            />
          </Stack>

          <SelectField
            name="lateralidad"
            label="Lateralidad"
            options={LATERALIDAD_OPTIONS}
            emptyLabel="Sin especificar"
            disabled={disabled}
          />
        </Stack>
      </Box>

      <Box>
        <SectionLabel>Vivienda</SectionLabel>
        <Stack spacing={2} sx={{ mt: 1.5 }}>
          <InputHook
            name="direccion"
            label="Dirección"
            placeholder="Ej. Urb. La Montaña, Calle 3, Casa 12, Turmero"
            size="small"
            fullWidth
            multiline
            minRows={2}
            disabled={disabled}
            rules={direccionRules}
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <SelectField
              name="sector"
              label="Sector"
              options={SECTOR_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
            <SelectField
              name="zona"
              label="Zona"
              options={ZONA_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <SelectField
              name="tipo_vivienda"
              label="Tipo de vivienda"
              options={TIPO_VIVIENDA_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
            <SelectField
              name="condicion_vivienda"
              label="Condición de vivienda"
              options={CONDICION_VIVIENDA_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
          </Stack>
        </Stack>
      </Box>

      <Box>
        <SectionLabel>Otros datos</SectionLabel>
        <Stack spacing={2} sx={{ mt: 1.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <SelectField
              name="becado"
              label="Becado"
              options={TRI_STATE_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
            <SelectField
              name="alojado"
              label="Alojado"
              options={TRI_STATE_OPTIONS}
              emptyLabel="Sin especificar"
              disabled={disabled}
            />
          </Stack>

          {showEstado && (
            <SelectField
              name="estado"
              label="Estado del estudiante"
              options={ESTADO_ESTUDIANTE_OPTIONS}
              required
              disabled={disabled}
            />
          )}

          <InputHook
            name="observaciones"
            label="Observaciones internas"
            size="small"
            fullWidth
            multiline
            minRows={2}
            disabled={disabled}
            rules={observacionesRules}
            helperText="Uso interno del colegio; no se muestra al representante."
          />
        </Stack>
      </Box>
    </Stack>
  );
}
