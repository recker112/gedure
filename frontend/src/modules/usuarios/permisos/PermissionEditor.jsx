/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExtensionOutlinedIcon from "@mui/icons-material/ExtensionOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Components
 */
import MarbeteTag from "../../../components/ui/MarbeteTag";
import { modules } from "../../../apps/registry";

/**
 * Module
 */
import { groupByModule, permissionStates } from "../permissions";
import { moduleLabel, permissionActionLabel, resourceLabel } from "../permissionLabels";
import { directPermissionBlockReason } from "../userRules";

function statusBadge(item) {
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
 * Editor aditivo de permisos (roles ∪ directos), puro respecto a mutations.
 * Agrupa cada módulo en un acordeón colapsable con icono, nombre y contador
 * `N de M` para escalar limpio conforme crecen los módulos.
 */
export default function PermissionEditor({
  roles = [],
  directPermissions = [],
  catalog,
  readOnly = false,
  grantLock,
  onToggleDirect,
}) {
  const [query, setQuery] = useState("");
  const [onlyGranted, setOnlyGranted] = useState(readOnly);
  const [expanded, setExpanded] = useState(() => {
    const first = catalog?.permisos?.groups?.[0]?.modulo;
    return first ? [first] : [];
  });

  const states = permissionStates(
    { roles, direct_permissions: directPermissions },
    catalog?.roles ?? [],
    catalog?.permisos?.all ?? [],
  );
  const groups = groupByModule(catalog?.permisos?.groups ?? [], states, { onlyGranted, query });
  const searching = query.trim() !== "";

  const toggleModule = (modulo, isOpen) => {
    setExpanded((prev) => (isOpen ? [...new Set([...prev, modulo])] : prev.filter((m) => m !== modulo)));
  };

  return (
    <Box>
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
        <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
          {groups.map((mod) => {
            const registered = modules[mod.modulo];
            const ModIcon = registered?.icon ?? ExtensionOutlinedIcon;
            const title = registered?.title ?? moduleLabel(mod.modulo);
            const summaryId = `perm-mod-${mod.modulo}`;
            const isOpen = searching || expanded.includes(mod.modulo);
            const allGranted = mod.grantedCount > 0 && mod.grantedCount === mod.totalCount;

            return (
              <Accordion
                key={mod.modulo}
                expanded={isOpen}
                onChange={(_, nextOpen) => toggleModule(mod.modulo, nextOpen)}
                disableGutters
                elevation={0}
                slotProps={{ transition: { unmountOnExit: true } }}
                sx={{
                  bgcolor: "transparent",
                  borderBottom: 1,
                  borderColor: "divider",
                  "&::before": { display: "none" },
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon fontSize="small" />}
                  id={summaryId}
                  aria-controls={`${summaryId}-content`}
                  sx={{ px: 0.5, minHeight: 48, "& .MuiAccordionSummary-content": { my: 1 } }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", width: "100%", pr: 1 }}>
                    <ModIcon fontSize="small" color={mod.grantedCount > 0 ? "primary" : "disabled"} aria-hidden />
                    <Typography variant="subtitle2" component="span" sx={{ flex: 1, minWidth: 0, fontWeight: 700 }}>
                      {title}
                    </Typography>
                    <MarbeteTag
                      color={mod.grantedCount > 0 ? "primary" : "default"}
                      variant={allGranted ? "solid" : "soft"}
                      holeColor="background.default"
                    >
                      {`${mod.grantedCount} de ${mod.totalCount}`}
                    </MarbeteTag>
                  </Stack>
                </AccordionSummary>

                <AccordionDetails id={`${summaryId}-content`} sx={{ px: 0.5, pt: 0, pb: 1.5 }}>
                  <Stack divider={<Divider />}>
                    {mod.resources.map(({ resource, items }) => (
                      <Box key={resource} sx={{ py: 1.25 }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, display: "block", mb: 0.75 }}>
                          {resourceLabel(resource)}
                        </Typography>
                        <Stack spacing={0.5}>
                          {items.map((item) => {
                            const badge = statusBadge(item);
                            const isRoleOnly = item.status === "role";
                            const isDirect = item.status === "direct" || item.status === "redundant";

                            let lockReason = null;
                            if (isRoleOnly) {
                              lockReason = `Concedido por ${item.sources.join(", ")}`;
                            } else if (readOnly) {
                              lockReason = "Solo lectura";
                            } else {
                              lockReason = directPermissionBlockReason({
                                canEditPermissions: !readOnly,
                                grantLock,
                                permission: item.name,
                                currentlyDirect: isDirect,
                              });
                            }

                            const disabled = Boolean(lockReason);
                            const checkbox = (
                              <Checkbox
                                size="small"
                                checked={item.granted}
                                disabled={disabled}
                                onChange={() => onToggleDirect?.(item.name)}
                                slotProps={{
                                  input: {
                                    "aria-label": `${permissionActionLabel(item.name)} (${item.name})`,
                                  },
                                }}
                                sx={{ p: 0.5 }}
                              />
                            );

                            return (
                              <Stack
                                key={item.name}
                                direction="row"
                                spacing={1}
                                sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, py: 0.25 }}
                              >
                                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                  {lockReason && !readOnly ? (
                                    <Tooltip title={lockReason} arrow>
                                      <span style={{ display: "inline-flex" }}>{checkbox}</span>
                                    </Tooltip>
                                  ) : (
                                    checkbox
                                  )}
                                  <Box sx={{ minWidth: 0 }}>
                                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                                      <Typography
                                        variant="body2"
                                        sx={{ fontSize: 13.5, color: item.granted ? "text.primary" : "text.secondary" }}
                                      >
                                        {permissionActionLabel(item.name)}
                                      </Typography>
                                      {lockReason && !isRoleOnly && !readOnly && (
                                        <LockOutlinedIcon sx={{ fontSize: 13, color: "text.disabled" }} aria-hidden />
                                      )}
                                    </Stack>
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
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
