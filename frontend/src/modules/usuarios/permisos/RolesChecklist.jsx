/**
 * MUI
 */
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

/**
 * Components
 */
import MarbeteTag from "../../../components/ui/MarbeteTag";

/**
 * Module
 */
import { OWNER_ROLE } from "../userRules";

/**
 * Lista editorial de roles seleccionables con `MarbeteTag`, bloqueo por
 * delegación/jerarquía y descripción. Reutilizada en la ficha (`UsuarioAccesoTab`)
 * y en el alta (`NuevoUsuarioPanel`).
 */
export default function RolesChecklist({
  roles,
  selected = [],
  getLockReason,
  showLockIcon = true,
  disabled = false,
  onToggle,
}) {
  if (roles.length === 0) {
    return (
      <Typography variant="body2" color="textSecondary">
        No hay roles disponibles en el catálogo.
      </Typography>
    );
  }

  return (
    <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
      {roles.map((role) => {
        const checked = selected.includes(role.name);
        const isRoleOwner = role.name === OWNER_ROLE;
        const lockReason = getLockReason?.(role, checked) ?? null;
        const rowDisabled = disabled || Boolean(lockReason);

        const checkbox = (
          <Checkbox
            size="small"
            checked={checked}
            disabled={rowDisabled}
            onChange={() => onToggle(role.name)}
            slotProps={{ input: { "aria-label": role.label } }}
            sx={{ p: 0.5 }}
          />
        );

        return (
          <Stack key={role.name} direction="row" spacing={1.25} sx={{ py: 1.25, alignItems: "flex-start" }}>
            {lockReason ? (
              <Tooltip title={lockReason} arrow>
                <span style={{ display: "inline-flex" }}>{checkbox}</span>
              </Tooltip>
            ) : (
              checkbox
            )}

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <MarbeteTag
                  color={isRoleOwner ? "primary" : "default"}
                  variant={isRoleOwner ? "solid" : "soft"}
                  holeColor="background.default"
                >
                  {role.label}
                </MarbeteTag>
                {lockReason && showLockIcon && (
                  <LockOutlinedIcon sx={{ fontSize: 14, color: "text.disabled" }} aria-hidden />
                )}
              </Stack>
              {role.description && (
                <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
                  {role.description}
                </Typography>
              )}
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}
