/**
 * MUI
 */
import Checkbox from "@mui/material/Checkbox";
import Tooltip from "@mui/material/Tooltip";

/**
 * Casilla de selección en bloque para una fila de persona, con tooltip de
 * motivo cuando la fila está bloqueada (uno mismo, baja u owner ajeno).
 */
export default function UsuarioRowCheckbox({ usuario, checked, lock, onToggle }) {
  const box = (
    <Checkbox
      size="small"
      checked={checked}
      disabled={Boolean(lock)}
      onClick={(event) => event.stopPropagation()}
      onChange={() => onToggle(usuario.id)}
      slotProps={{ input: { "aria-label": `Seleccionar a ${usuario.name}` } }}
      sx={{ p: 0.5 }}
    />
  );

  if (!lock) return box;

  return (
    <Tooltip title={lock} arrow>
      <span onClick={(event) => event.stopPropagation()} style={{ display: "inline-flex" }}>
        {box}
      </span>
    </Tooltip>
  );
}
