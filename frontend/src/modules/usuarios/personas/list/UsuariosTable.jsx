/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { initialsOf } from "../../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { formatDateTime } from "../../permisos/permissionLabels";
import EstadoChip from "../EstadoChip";
import RoleChips from "./RoleChips";
import UsuarioRowCheckbox from "./UsuarioRowCheckbox";

/**
 * Tabla editorial de personas en escritorio (sin caja/Paper, cabecera en
 * versalitas sobre el lienzo).
 */
export default function UsuariosTable({ items, rolesByName, selectedId, selection, onSelect }) {
  const selecting = Boolean(selection?.enabled);

  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de personas"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
          "& th": {
            px: 1.5,
            py: 1.25,
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "text.secondary",
            borderBottom: 1,
            borderColor: "text.primary",
            whiteSpace: "nowrap",
          },
          "& td": {
            px: 1.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: "divider",
            verticalAlign: "middle",
          },
        }}
      >
        <thead>
          <tr>
            {selecting && (
              <th scope="col" style={{ width: 42, paddingRight: 0 }}>
                <Checkbox
                  size="small"
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected && !selection.allSelected}
                  disabled={selection.eligibleCount === 0}
                  onChange={selection.onToggleAll}
                  slotProps={{ input: { "aria-label": "Seleccionar página" } }}
                  sx={{ p: 0.5 }}
                />
              </th>
            )}
            <th scope="col">Persona</th>
            <th scope="col">Correo</th>
            <th scope="col">Roles</th>
            <th scope="col">Estado</th>
            <th scope="col" style={{ textAlign: "right" }}>Último acceso</th>
          </tr>
        </thead>
        <tbody>
          {items.map((usuario) => {
            const isPanelSelected = selectedId === usuario.id;
            const isChecked = selecting && selection.isSelected(usuario.id);
            const highlighted = isPanelSelected || isChecked;
            const holeColor = highlighted ? "primary.light" : "background.default";
            const lock = selecting ? selection.lockReason(usuario) : null;

            return (
              <Box
                key={usuario.id}
                component="tr"
                onClick={() => onSelect(usuario)}
                sx={{
                  cursor: "pointer",
                  bgcolor: highlighted ? "primary.light" : "transparent",
                  borderLeft: 3,
                  borderLeftStyle: "solid",
                  borderLeftColor: highlighted ? "primary.main" : "transparent",
                  transition: "background-color 0.15s ease, border-color 0.15s ease",
                  "&:hover": {
                    bgcolor: highlighted ? "primary.light" : "action.hover",
                    borderLeftColor: highlighted ? "primary.main" : "divider",
                  },
                }}
              >
                {selecting && (
                  <td style={{ paddingRight: 0 }}>
                    <UsuarioRowCheckbox
                      usuario={usuario}
                      checked={isChecked}
                      lock={lock}
                      onToggle={selection.onToggle}
                    />
                  </td>
                )}
                <td>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <Avatar
                      aria-hidden
                      sx={{
                        width: 34,
                        height: 34,
                        fontSize: 12.5,
                        fontWeight: 700,
                        bgcolor: highlighted ? "primary.main" : "background.paper",
                        color: highlighted ? "primary.contrastText" : "primary.main",
                        border: 1,
                        borderColor: highlighted ? "primary.main" : "divider",
                      }}
                    >
                      {initialsOf(usuario.name || usuario.username)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <ButtonBase
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelect(usuario);
                        }}
                        sx={{ textAlign: "left", display: "block", fontWeight: 600, fontSize: 14, color: "text.primary" }}
                      >
                        {usuario.name}
                      </ButtonBase>
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        {usuario.username}
                      </Typography>
                    </Box>
                  </Stack>
                </td>
                <td>
                  <Typography variant="body2" color="textSecondary" noWrap sx={{ maxWidth: 240 }}>
                    {usuario.email}
                  </Typography>
                </td>
                <td>
                  <RoleChips roles={usuario.roles} rolesByName={rolesByName} max={1} holeColor={holeColor} />
                </td>
                <td>
                  <EstadoChip estado={usuario.estado} />
                </td>
                <td style={{ textAlign: "right" }}>
                  <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {formatDateTime(usuario.last_login_at, "Sin accesos")}
                  </Typography>
                </td>
              </Box>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
