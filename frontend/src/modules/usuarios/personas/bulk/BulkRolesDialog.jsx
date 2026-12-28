/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ResponsiveDialog from "../../../../components/ui/ResponsiveDialog";
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useBulkUsuarioRolesMutation } from "../../usuariosApi";
import { useGrantLock } from "../../permisos/useGrantLock";
import { OWNER_ROLE } from "../../userRules";

function BulkRolesForm({ selectedIds, rolesCatalog, onClose, onComplete }) {
  const [toAdd, setToAdd] = useState([]);
  const [toRemove, setToRemove] = useState([]);
  const [bulkRoles, { isLoading }] = useBulkUsuarioRolesMutation();
  const grantLock = useGrantLock(rolesCatalog);

  // El rol owner nunca se asigna ni se quita en bloque (regla del backend).
  const editableRoles = rolesCatalog.filter((role) => role.name !== OWNER_ROLE);

  const toggleAdd = (roleName) => {
    setToAdd((prev) => (prev.includes(roleName) ? prev.filter((r) => r !== roleName) : [...prev, roleName]));
    setToRemove((prev) => prev.filter((r) => r !== roleName));
  };

  const toggleRemove = (roleName) => {
    setToRemove((prev) => (prev.includes(roleName) ? prev.filter((r) => r !== roleName) : [...prev, roleName]));
    setToAdd((prev) => prev.filter((r) => r !== roleName));
  };

  const canSubmit = !isLoading && selectedIds.length > 0 && (toAdd.length > 0 || toRemove.length > 0);

  const handleSubmit = async () => {
    try {
      const res = await bulkRoles({ userIds: selectedIds, add: toAdd, remove: toRemove }).unwrap();
      onComplete(res?.data?.failed ?? []);
    } catch {
      // El aviso ya lo mostró `onQueryStarted` de la mutación.
    }
  };

  return (
    <>
      <DialogTitle id="bulk-roles-dialog-title">
        Cambiar roles en bloque ({selectedIds.length})
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2.5 }}>
          Elige los roles que quieres añadir o quitar a las personas seleccionadas. El rol Owner solo se cambia individualmente.
        </Typography>

        <Stack spacing={2.5}>
          <Box>
            <SectionLabel>Añadir roles</SectionLabel>
            <Stack>
              {editableRoles.map((role) => {
                const allowed = grantLock.canGrantRole(role.name);
                const checked = toAdd.includes(role.name);
                const control = (
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={checked}
                        disabled={!allowed || isLoading}
                        onChange={() => toggleAdd(role.name)}
                        slotProps={{ input: { "aria-label": `Añadir ${role.label}` } }}
                      />
                    }
                    label={<Typography variant="body2">{role.label}</Typography>}
                  />
                );

                return allowed ? (
                  <Box key={role.name}>{control}</Box>
                ) : (
                  <Tooltip key={role.name} title="No puedes conceder permisos que no tienes" arrow>
                    <Box sx={{ width: "fit-content" }}>{control}</Box>
                  </Tooltip>
                );
              })}
            </Stack>
          </Box>

          <Divider />

          <Box>
            <SectionLabel>Quitar roles</SectionLabel>
            <Stack>
              {editableRoles.map((role) => (
                <FormControlLabel
                  key={role.name}
                  control={
                    <Checkbox
                      size="small"
                      checked={toRemove.includes(role.name)}
                      disabled={isLoading}
                      onChange={() => toggleRemove(role.name)}
                      slotProps={{ input: { "aria-label": `Quitar ${role.label}` } }}
                    />
                  }
                  label={<Typography variant="body2">{role.label}</Typography>}
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" disabled={isLoading} onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="contained" disabled={!canSubmit} onClick={handleSubmit}>
          {isLoading ? "Aplicando…" : "Aplicar cambios"}
        </Button>
      </DialogActions>
    </>
  );
}

/**
 * Diálogo de asignación/revocación de roles en bloque (`POST /usuarios/roles/bloque`).
 */
export default function BulkRolesDialog({ open, selectedIds, rolesCatalog, onClose, onComplete }) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      aria-labelledby="bulk-roles-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      {open && (
        <BulkRolesForm
          selectedIds={selectedIds}
          rolesCatalog={rolesCatalog}
          onClose={onClose}
          onComplete={onComplete}
        />
      )}
    </ResponsiveDialog>
  );
}
