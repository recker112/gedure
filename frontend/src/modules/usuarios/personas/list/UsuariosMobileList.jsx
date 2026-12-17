/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import { formatDateTime } from "../../permisos/permissionLabels";
import EstadoChip from "../EstadoChip";
import RoleChips from "./RoleChips";
import UsuarioRowCheckbox from "./UsuarioRowCheckbox";

/**
 * Lista móvil de personas separada por filetes sobre el lienzo.
 */
export default function UsuariosMobileList({ items, rolesByName, selectedId, selection, onSelect }) {
  const selecting = Boolean(selection?.enabled);

  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {selecting && selection.eligibleCount > 0 && (
        <Stack
          direction="row"
          spacing={1}
          sx={{ py: 1, px: 1.5, alignItems: "center", borderBottom: 1, borderColor: "divider" }}
        >
          <Checkbox
            size="small"
            checked={selection.allSelected}
            indeterminate={selection.someSelected && !selection.allSelected}
            onChange={selection.onToggleAll}
            slotProps={{ input: { "aria-label": "Seleccionar página" } }}
            sx={{ p: 0.5 }}
          />
          <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
            Seleccionar página
          </Typography>
        </Stack>
      )}

      {items.map((usuario) => {
        const isPanelSelected = selectedId === usuario.id;
        const isChecked = selecting && selection.isSelected(usuario.id);
        const highlighted = isPanelSelected || isChecked;
        const holeColor = highlighted ? "primary.light" : "background.default";
        const lock = selecting ? selection.lockReason(usuario) : null;

        return (
          <Box
            key={usuario.id}
            onClick={() => onSelect(usuario)}
            sx={{
              cursor: "pointer",
              py: 2,
              px: 1.5,
              borderBottom: 1,
              borderBottomColor: "divider",
              borderLeft: 3,
              borderLeftStyle: "solid",
              borderLeftColor: highlighted ? "primary.main" : "transparent",
              bgcolor: highlighted ? "primary.light" : "transparent",
              "&:hover": { bgcolor: highlighted ? "primary.light" : "action.hover" },
            }}
          >
            <Stack
              direction="row"
              spacing={1.25}
              sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", minWidth: 0 }}>
                {selecting && (
                  <UsuarioRowCheckbox
                    usuario={usuario}
                    checked={isChecked}
                    lock={lock}
                    onToggle={selection.onToggle}
                  />
                )}
                <Box sx={{ minWidth: 0 }}>
                  <ButtonBase
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(usuario);
                    }}
                    sx={{ textAlign: "left", display: "block", fontWeight: 700, fontSize: 15, color: "text.primary" }}
                  >
                    {usuario.name}
                  </ButtonBase>
                  <Typography variant="caption" color="textSecondary" component="p" sx={{ fontFamily: "monospace" }}>
                    {usuario.username}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" component="p" noWrap>
                    {usuario.email}
                  </Typography>
                </Box>
              </Stack>
              <EstadoChip estado={usuario.estado} />
            </Stack>

            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mt: 1 }}>
              <RoleChips roles={usuario.roles} rolesByName={rolesByName} max={1} holeColor={holeColor} />
              <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                {formatDateTime(usuario.last_login_at, "Sin accesos")}
              </Typography>
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}
