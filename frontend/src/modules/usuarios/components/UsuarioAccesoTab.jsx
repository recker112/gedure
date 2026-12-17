/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import MarbeteTag from "../../../components/ui/MarbeteTag";

/**
 * Module
 */
import { groupByModule, permissionStates } from "../permissions";
import { moduleLabel, permissionActionLabel, resourceLabel } from "../permissionLabels";

function stateBadge(item) {
  if (item.status === "redundant") {
    return { label: `Directo (redundante · ${item.sources.join(", ")})`, color: "warning" };
  }
  if (item.status === "role") {
    return { label: `Por ${item.sources.join(", ")}`, color: "primary" };
  }
  if (item.status === "direct") {
    return { label: "Directo", color: "secondary" };
  }
  return null;
}

/**
 * Pestaña Acceso de la ficha (solo lectura en esta fase): roles asignados y
 * permisos efectivos agrupados por módulo y recurso.
 */
export default function UsuarioAccesoTab({ usuario, catalog }) {
  const [query, setQuery] = useState("");
  const [onlyGranted, setOnlyGranted] = useState(true);

  const isOwner = (usuario.roles ?? []).includes("owner");

  if (isOwner) {
    return (
      <Alert severity="info" variant="standard">
        <AlertTitle>Acceso total como Owner</AlertTitle>
        Esta cuenta tiene el rol Owner y pasa todas las comprobaciones de permisos del sistema.
      </Alert>
    );
  }

  const states = permissionStates(usuario, catalog.roles, catalog.permisos.all);
  const groups = groupByModule(catalog.permisos.groups, states, { onlyGranted, query });

  return (
    <Stack spacing={3}>
      <Box>
        <SectionLabel>Roles asignados</SectionLabel>
        {(usuario.roles ?? []).length > 0 ? (
          <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
            {usuario.roles.map((roleName) => {
              const info = catalog.rolesByName[roleName];
              const isRoleOwner = roleName === "owner";
              return (
                <Box key={roleName} sx={{ py: 1.5 }}>
                  <MarbeteTag
                    color={isRoleOwner ? "primary" : "default"}
                    variant={isRoleOwner ? "solid" : "soft"}
                    holeColor="background.default"
                  >
                    {info?.label ?? roleName}
                  </MarbeteTag>
                  {info?.description && (
                    <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.75 }}>
                      {info.description}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Stack>
        ) : (
          <Typography variant="body2" color="textSecondary">
            Esta persona no tiene roles asignados.
          </Typography>
        )}
      </Box>

      <Box>
        <SectionLabel>Permisos efectivos</SectionLabel>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" }, mb: 2 }}>
          <TextField
            size="small"
            fullWidth
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filtrar permisos…"
            slotProps={{
              input: {
                "aria-label": "Filtrar permisos",
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <FormControlLabel
            control={<Switch size="small" checked={onlyGranted} onChange={(e) => setOnlyGranted(e.target.checked)} />}
            label={<Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>Solo concedidos</Typography>}
            sx={{ m: 0 }}
          />
        </Stack>

        {groups.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            {onlyGranted && !query
              ? "Esta cuenta no tiene permisos concedidos todavía."
              : "Ningún permiso coincide con el filtro actual."}
          </Typography>
        ) : (
          <Stack spacing={3}>
            {groups.map((mod) => (
              <Box key={mod.modulo}>
                <Stack
                  direction="row"
                  sx={{
                    pb: 0.75,
                    borderBottom: 1,
                    borderColor: "text.primary",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {moduleLabel(mod.modulo)}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {mod.grantedCount} de {mod.totalCount}
                  </Typography>
                </Stack>

                <Stack divider={<Divider />}>
                  {mod.resources.map(({ resource, items }) => (
                    <Box key={resource} sx={{ py: 1.25 }}>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, display: "block", mb: 0.75 }}>
                        {resourceLabel(resource)}
                      </Typography>
                      <Stack spacing={0.75}>
                        {items.map((item) => {
                          const badge = stateBadge(item);
                          return (
                            <Stack
                              key={item.name}
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}
                            >
                              <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                {item.granted ? (
                                  <CheckCircleOutlineIcon fontSize="small" color="primary" aria-hidden />
                                ) : (
                                  <RadioButtonUncheckedIcon fontSize="small" color="disabled" aria-hidden />
                                )}
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography variant="body2" sx={{ fontSize: 13.5, color: item.granted ? "text.primary" : "text.secondary" }}>
                                    {permissionActionLabel(item.name)}
                                  </Typography>
                                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace", fontSize: 11 }}>
                                    {item.name}
                                  </Typography>
                                </Box>
                              </Stack>
                              {badge && (
                                <Chip
                                  size="small"
                                  label={badge.label}
                                  color={badge.color}
                                  variant="outlined"
                                  sx={{ height: 22, fontSize: 11, flexShrink: 0 }}
                                />
                              )}
                            </Stack>
                          );
                        })}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
