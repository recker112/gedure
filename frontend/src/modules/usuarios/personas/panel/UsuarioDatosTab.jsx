/**
 * RHF
 */
import { useController, useFormContext } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../../components/form/inputs/InputHook";

/**
 * Module
 */
import { SEXO_LABELS, formatDateTime } from "../../permisos/permissionLabels";
import { direccionRules, emailRules, nameRules, requiresCedula, telefonoRules, usernameRules } from "../../rules";

function ReadOnlyRow({ label, value }) {
  return (
    <Box sx={{ py: 1.5 }}>
      <Typography variant="caption" color="textSecondary" component="dt" sx={{ display: "block", mb: 0.25 }}>
        {label}
      </Typography>
      <Typography variant="body2" component="dd" sx={{ m: 0, fontWeight: value ? 500 : 400, color: value ? "text.primary" : "text.secondary" }}>
        {value || "No registrado"}
      </Typography>
    </Box>
  );
}

function SexoSelect({ disabled }) {
  const { control } = useFormContext();
  const {
    field,
    fieldState: { invalid, error },
  } = useController({ name: "sexo", control, defaultValue: "" });

  return (
    <FormControl size="small" fullWidth error={invalid} disabled={disabled}>
      <InputLabel id="usuario-sexo-label">Sexo</InputLabel>
      <Select labelId="usuario-sexo-label" label="Sexo" {...field} value={field.value ?? ""}>
        <MenuItem value="">Sin especificar</MenuItem>
        <MenuItem value="F">{SEXO_LABELS.F}</MenuItem>
        <MenuItem value="M">{SEXO_LABELS.M}</MenuItem>
      </Select>
      {error && <FormHelperText>{error.message}</FormHelperText>}
    </FormControl>
  );
}

/**
 * Pestaña Datos de la ficha: formulario editable (conectado al `FormProvider`
 * de `UsuarioPanel`) cuando `canEditData` es true, o vista limpia de solo
 * lectura en caso contrario (sin permiso o cuenta dada de baja).
 */
export default function UsuarioDatosTab({ usuario, canEditData, canEditEmail, manageLock }) {
  if (!canEditData) {
    const rows = [
      { label: "Nombre completo", value: usuario.name },
      { label: "Cédula / usuario", value: usuario.username },
      { label: "Correo electrónico", value: usuario.email },
      { label: "Teléfono", value: usuario.telefono },
      { label: "Sexo", value: usuario.sexo ? SEXO_LABELS[usuario.sexo] ?? usuario.sexo : null },
      { label: "Dirección", value: usuario.direccion },
      { label: "Fecha de registro", value: formatDateTime(usuario.created_at, null) },
    ];

    return (
      <Stack spacing={2}>
        {manageLock && (
          <Alert severity="info" variant="standard">
            {manageLock}
          </Alert>
        )}
        <Box component="dl" sx={{ m: 0 }}>
          {rows.map((row, idx) => (
            <Box key={row.label}>
              <ReadOnlyRow label={row.label} value={row.value} />
              {idx < rows.length - 1 && <Divider />}
            </Box>
          ))}
        </Box>
      </Stack>
    );
  }

  const cedulaRequired = requiresCedula(usuario.roles);

  return (
    <Stack spacing={2.25}>
      <InputHook
        name="name"
        label="Nombre completo"
        size="small"
        fullWidth
        rules={nameRules}
      />

      <InputHook
        name="username"
        label={cedulaRequired ? "Cédula" : "Cédula o usuario"}
        size="small"
        fullWidth
        rules={usernameRules(usuario.roles)}
        helperText={cedulaRequired ? "Obligatorio en formato cédula (ej. 12345678 o E84123456)." : ""}
      />

      <InputHook
        name="email"
        label="Correo electrónico"
        type="email"
        size="small"
        fullWidth
        disabled={!canEditEmail}
        rules={canEditEmail ? emailRules : null}
        helperText={
          canEditEmail
            ? "Cambiar el correo revoca las sesiones activas de esta cuenta."
            : "Tu propio correo no se edita desde la administración."
        }
      />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <InputHook
          name="telefono"
          label="Teléfono"
          size="small"
          fullWidth
          placeholder="0412-1234567"
          rules={telefonoRules}
        />
        <SexoSelect disabled={!canEditData} />
      </Stack>

      <InputHook
        name="direccion"
        label="Dirección"
        placeholder="Ej. Urb. La Montaña, Calle 3, Casa 12, Turmero"
        size="small"
        fullWidth
        multiline
        minRows={2}
        rules={direccionRules}
      />

      <Divider />

      <Typography variant="caption" color="textSecondary">
        Registrada el {formatDateTime(usuario.created_at)}.
      </Typography>
    </Stack>
  );
}
