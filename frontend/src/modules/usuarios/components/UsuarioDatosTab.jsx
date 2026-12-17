/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import { SEXO_LABELS, formatDateTime } from "../permissionLabels";

function InfoRow({ label, value }) {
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

/**
 * Pestaña Datos de la ficha de una persona (solo lectura en esta fase).
 */
export default function UsuarioDatosTab({ usuario }) {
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
    <Box component="dl" sx={{ m: 0 }}>
      {rows.map((row, idx) => (
        <Box key={row.label}>
          <InfoRow label={row.label} value={row.value} />
          {idx < rows.length - 1 && <Divider />}
        </Box>
      ))}
    </Box>
  );
}
