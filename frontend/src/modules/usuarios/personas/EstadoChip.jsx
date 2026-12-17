/**
 * MUI
 */
import Chip from "@mui/material/Chip";

/**
 * Module
 */
import { ESTADO_META } from "../permisos/permissionLabels";

/**
 * Etiqueta de estado derivado de la cuenta (`activo`, `pendiente`,
 * `suspendido`, `baja`) con los colores semánticos del tema MUI.
 */
export default function EstadoChip({ estado, size = "small" }) {
  const meta = ESTADO_META[estado] ?? { label: estado ?? "—", color: "default" };

  return (
    <Chip
      size={size}
      label={meta.label}
      color={meta.color}
      variant={estado === "baja" ? "outlined" : "filled"}
      sx={{ fontWeight: 600, height: size === "small" ? 24 : 28 }}
    />
  );
}
