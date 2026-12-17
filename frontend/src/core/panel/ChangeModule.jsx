/**
 * React
 */
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Popover from "@mui/material/Popover";
import Fade from "@mui/material/Fade";
import { useTheme } from "@mui/material/styles";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

/**
 * Components
 */
import { PANEL_PATH } from "../../components/routers/Routers";
import { moduleKeyOf } from "../../apps/moduleUrl";
import { useIsDesktop } from "../../hooks/theme/useIsDesktop";
import { usePanelMenu } from "./usePanelMenu";

/** Primera URL navegable de un módulo (incluyendo grupos anidados). */
function firstEntryUrl(entries) {
  for (const entry of entries ?? []) {
    if (entry.children) {
      const nested = firstEntryUrl(entry.children);
      if (nested) return nested;
    } else if (entry.url) {
      return entry.url;
    }
  }
  return PANEL_PATH;
}

/**
 * Botón «Cambiar módulo» del Drawer y su
 * Popover con «Volver al inicio» y los módulos visibles para el usuario.
 */
export default function ChangeModule({ onNavigate }) {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { pathname } = useLocation();
  const menu = usePanelMenu();
  const [anchorEl, setAnchorEl] = useState(null);

  const open = Boolean(anchorEl);
  const currentKey = moduleKeyOf(pathname);
  const onHome = pathname.replace(/\/+$/, "") === PANEL_PATH;

  const handleClose = () => setAnchorEl(null);
  const handleSelect = () => {
    handleClose();
    onNavigate();
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<SwapHorizIcon />}
        fullWidth
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{
          justifyContent: "flex-start",
          borderColor: "divider",
          bgcolor: "background.paper",
          color: "text.primary",
          "&:hover": {
            borderColor: "primary.main",
            bgcolor: "action.hover",
          },
        }}
      >
        Cambiar módulo
      </Button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        slots={{ transition: Fade }}
        transitionDuration={{
          enter: theme.transitions.duration.enteringScreen,
          exit: theme.transitions.duration.leavingScreen,
        }}
        anchorOrigin={
          isDesktop
            ? { vertical: "bottom", horizontal: "left" }
            : { vertical: "top", horizontal: "center" }
        }
        transformOrigin={
          isDesktop
            ? { vertical: "top", horizontal: "left" }
            : { vertical: "bottom", horizontal: "center" }
        }
        slotProps={{
          paper: {
            sx: {
              mt: isDesktop ? 0.75 : 0,
              mb: isDesktop ? 0 : 0.75,
              minWidth: 244,
              border: 1,
              borderColor: "divider",
              boxShadow: "0 18px 40px -16px rgba(0, 0, 0, 0.25)",
            },
          },
        }}
      >
        <Box sx={{ py: 0.5 }}>
          <List dense disablePadding>
            <ListItemButton
              component={RouterLink}
              to={PANEL_PATH}
              selected={onHome}
              onClick={handleSelect}
              sx={{
                mx: 0.75,
                borderRadius: 1,
                "&.Mui-selected": { bgcolor: "primary.light", color: "primary.main" },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
                <HomeOutlinedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="Volver al inicio"
                slotProps={{ primary: { sx: { fontWeight: onHome ? 600 : 500 } } }}
              />
            </ListItemButton>

            {menu.length > 0 && <Divider sx={{ my: 0.75 }} />}

            {menu.length > 0 && (
              <ListSubheader
                disableSticky
                sx={{
                  bgcolor: "transparent",
                  lineHeight: "28px",
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "text.secondary",
                }}
              >
                Módulos
              </ListSubheader>
            )}

            {menu.map((mod) => {
              const Icon = mod.icon;
              const selected = currentKey === mod.key;
              if (mod.disabled) {
                return (
                  <ListItemButton key={mod.key} disabled sx={{ mx: 0.75, borderRadius: 1 }}>
                    {Icon && (
                      <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
                        <Icon fontSize="small" />
                      </ListItemIcon>
                    )}
                    <ListItemText primary={mod.title} />
                    <Chip label="Pronto" size="small" variant="outlined" sx={{ height: 20, fontSize: 10.5 }} />
                  </ListItemButton>
                );
              }
              return (
                <ListItemButton
                  key={mod.key}
                  component={RouterLink}
                  to={firstEntryUrl(mod.entries)}
                  selected={selected}
                  onClick={handleSelect}
                  sx={{
                    mx: 0.75,
                    borderRadius: 1,
                    "&.Mui-selected": { bgcolor: "primary.light", color: "primary.main" },
                  }}
                >
                  {Icon && (
                    <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
                      <Icon fontSize="small" />
                    </ListItemIcon>
                  )}
                  <ListItemText
                    primary={mod.title}
                    slotProps={{ primary: { sx: { fontWeight: selected ? 600 : 500 } } }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Box>
      </Popover>
    </>
  );
}
