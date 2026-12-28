/**
 * React
 */
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import Typography from "@mui/material/Typography";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CloseIcon from "@mui/icons-material/Close";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlined";

/**
 * Components
 */
import GedureLogo from "../../components/brand/GedureLogo";
import SectionLabel from "../../components/ui/SectionLabel";
import { bottomSheetPaperSx } from "../../components/menu/bottomSheet";
import { moduleKeyOf } from "../../apps/moduleUrl";
import { useIsDesktop } from "../../hooks/theme/useIsDesktop";
import { usePanelMenu } from "./usePanelMenu";
import ChangeModule from "./ChangeModule";

export const PANEL_DRAWER_ID = "menu-panel";
const DRAWER_WIDTH = 264;

/** URLs navegables (hojas) de un conjunto de entradas. */
const leafUrls = (entries) => entries.flatMap((entry) => (entry.children ? leafUrls(entry.children) : [entry.url]));

/** Entrada activa dentro del módulo actual (URL más específica). */
function activeUrlIn(pathname, entries) {
  const path = pathname.replace(/\/+$/, "");
  return leafUrls(entries)
    .filter((url) => path === url || path.startsWith(`${url}/`))
    .sort((a, b) => b.length - a.length)[0];
}

const navItemSx = {
  borderLeft: 3,
  borderColor: "transparent",
  borderRadius: "0 6px 6px 0",
  mb: 0.25,
  minHeight: 42,
  "&.Mui-selected": {
    bgcolor: "primary.light",
    color: "primary.main",
    borderLeftColor: "primary.main",
    "& .MuiListItemIcon-root": { color: "primary.main" },
  },
  "&.Mui-selected .MuiListItemText-primary": { fontWeight: 600 },
};

function NavLeaf({ title, icon: Icon, url, active, depth = 0, onNavigate }) {
  const selected = active === url;

  return (
    <ListItemButton
      component={RouterLink}
      to={url}
      selected={selected}
      aria-current={selected ? "page" : undefined}
      onClick={onNavigate}
      sx={{ ...navItemSx, pl: 1.75 + depth * 2 }}
    >
      {Icon && (
        <ListItemIcon sx={{ minWidth: 34 }}>
          <Icon fontSize="small" />
        </ListItemIcon>
      )}
      <ListItemText primary={title} slotProps={{ primary: { sx: { fontSize: 14 } } }} />
    </ListItemButton>
  );
}

function NavGroup({ entry, active, depth = 0, onNavigate }) {
  const containsActive = leafUrls(entry.children).includes(active);
  const [open, setOpen] = useState(containsActive);

  // Si se navega desde fuera a una hija del grupo, se abre al instante sin efecto.
  const [prevContains, setPrevContains] = useState(containsActive);
  if (containsActive !== prevContains) {
    setPrevContains(containsActive);
    if (containsActive) setOpen(true);
  }

  const Icon = entry.icon;

  return (
    <Box component="li" sx={{ listStyle: "none" }}>
      <ListItemButton
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        sx={{ ...navItemSx, pl: 1.75 + depth * 2 }}
      >
        {Icon && (
          <ListItemIcon sx={{ minWidth: 34 }}>
            <Icon fontSize="small" />
          </ListItemIcon>
        )}
        <ListItemText
          primary={entry.title}
          slotProps={{ primary: { sx: { fontSize: 14, fontWeight: containsActive ? 600 : 500 } } }}
        />
        {open ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
      </ListItemButton>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <List disablePadding>
          <NavEntries entries={entry.children} active={active} depth={depth + 1} onNavigate={onNavigate} />
        </List>
      </Collapse>
    </Box>
  );
}

function NavEntries({ entries, active, depth = 0, onNavigate }) {
  return entries.map((entry) =>
    entry.children ? (
      <NavGroup key={entry.url} entry={entry} active={active} depth={depth} onNavigate={onNavigate} />
    ) : (
      <NavLeaf key={entry.url} {...entry} active={active} depth={depth} onNavigate={onNavigate} />
    ),
  );
}

/**
 * Cajón de navegación contextual del panel:
 * - Escritorio (`md+`): lateral izquierdo de 264px con logo animado.
 * - Móvil (`< md`): hoja inferior deslizable (`SwipeableDrawer` con asa).
 *
 * Muestra arriba «Cambiar módulo» y, debajo del filete, SOLO las subrutas del
 * módulo activo para que el menú nunca se sature al crecer el roadmap.
 */
export default function PanelDrawer({ open, onOpen, onClose }) {
  const isDesktop = useIsDesktop();
  const { pathname } = useLocation();
  const menu = usePanelMenu();

  const currentKey = moduleKeyOf(pathname);
  const currentModule = menu.find((mod) => mod.key === currentKey && !mod.disabled);
  const active = currentModule ? activeUrlIn(pathname, currentModule.entries) : undefined;

  return (
    <SwipeableDrawer
      id={PANEL_DRAWER_ID}
      anchor={isDesktop ? "left" : "bottom"}
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            ...bottomSheetPaperSx,
            width: isDesktop ? DRAWER_WIDTH : "100%",
            maxHeight: isDesktop ? "100%" : "82vh",
            pt: isDesktop ? "env(safe-area-inset-top)" : 0,
            pb: isDesktop ? 0 : "env(safe-area-inset-bottom)",
            pl: "env(safe-area-inset-left)",
            pr: "env(safe-area-inset-right)",
            bgcolor: "background.surface",
          },
        },
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%", p: 2 }}>
        {!isDesktop && (
          <Stack direction="row" sx={{ justifyContent: "center", pb: 1.5 }}>
            <Box aria-hidden sx={{ width: 42, height: 4, borderRadius: 99, bgcolor: "text.disabled", opacity: 0.55 }} />
          </Stack>
        )}

        <Stack spacing={1.5} sx={{ mb: 2, flexShrink: 0 }}>
          {isDesktop && (
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
              <GedureLogo animated height={26} />
              <IconButton size="small" aria-label="Cerrar menú" onClick={onClose}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          )}

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              Cambiar de módulo
            </Typography>
            <Typography variant="caption" color="textSecondary" component="p">
              Accede a todos los módulos disponibles
            </Typography>
          </Box>

          <ChangeModule onNavigate={onClose} />
        </Stack>

        <Divider sx={{ borderColor: "text.primary", flexShrink: 0 }} />

        <Box component="nav" aria-label="Menú del panel" sx={{ flexGrow: 1, overflowY: "auto", pt: 1.75 }}>
          {currentModule ? (
            <>
              <SectionLabel sx={{ px: 1.5, mb: 1 }}>{currentModule.title}</SectionLabel>
              <List disablePadding>
                <NavEntries entries={currentModule.entries} active={active} onNavigate={onClose} />
              </List>
            </>
          ) : (
            <Typography variant="body2" color="textSecondary" sx={{ px: 1, pt: 0.5, fontSize: 13.5, lineHeight: 1.6 }}>
              {menu.length > 0
                ? "Elige un módulo en «Cambiar módulo» para ver sus secciones aquí."
                : "Aún no hay módulos disponibles para tu cuenta."}
            </Typography>
          )}
        </Box>

        <Divider sx={{ flexShrink: 0, my: 1 }} />

        <List disablePadding sx={{ flexShrink: 0 }}>
          <NavLeaf
            title="Cartelera"
            icon={CampaignOutlinedIcon}
            url="/gedure/cartelera"
            active={pathname}
            onNavigate={onClose}
          />
          <NavLeaf
            title="Ayuda y soporte"
            icon={HelpOutlineIcon}
            url="/gedure/ayuda"
            active={pathname}
            onNavigate={onClose}
          />
        </List>
      </Box>
    </SwipeableDrawer>
  );
}
