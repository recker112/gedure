/**
 * React Router
 */
import { Link as RouterLink, useLocation } from "react-router-dom";

/**
 * MUI
 */
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import MenuIcon from "@mui/icons-material/Menu";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";

/**
 * Components
 */
import GedureLogo from "../../components/brand/GedureLogo";
import { PANEL_PATH } from "../../components/routers/Routers";
import { useSessionUser } from "../../hooks/auth/useSessionUser";
import { initialsOf } from "../../hooks/auth/useSessionNav";
import { modules } from "../../apps/registry";
import { moduleKeyOf } from "../../apps/moduleUrl";
import { activePanelNavItem, PANEL_NAV_ITEMS } from "./panelNav";
import NotificationsBell from "./NotificationsBell";

/**
 * AppBar del panel: plano, sticky y despejado.
 * - Desde `md`: botón de menú, logo de Gedure (+ módulo activo), enlaces
 *   subrayados y avatar circular a la derecha.
 * - Por debajo de `md`: solo el logo (+ módulo activo); el botón de menú,
 *   los enlaces y la cuenta pasan a la barra inferior (`PanelBottomNav`).
 */
export default function PanelAppBar({
  menuOpen,
  menuId,
  onOpenMenu,
  onOpenAccountMenu,
  accountOpen,
  notifications,
  onOpenNotifications,
  onCloseNotifications,
}) {
  const { pathname } = useLocation();
  const { name, username } = useSessionUser();
  const current = modules[moduleKeyOf(pathname)];
  const activeNav = activePanelNavItem(pathname, PANEL_NAV_ITEMS);
  const displayName = name || username;
  const initials = initialsOf(displayName);

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: "background.appbar",
        color: "text.primary",
        pt: "env(safe-area-inset-top)",
        pl: "env(safe-area-inset-left)",
        pr: "env(safe-area-inset-right)",
      }}
    >
      <Toolbar sx={{ gap: 1.25, minHeight: { xs: 58, md: 64 } }}>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="Abrir menú"
          aria-controls={menuId}
          aria-expanded={menuOpen}
          data-tour="panel-menu"
          onClick={onOpenMenu}
          sx={{ display: { xs: "none", md: "inline-flex" } }}
        >
          <MenuIcon />
        </IconButton>

        <Stack
          component={RouterLink}
          to={PANEL_PATH}
          aria-label="Gedure, ir al inicio del panel"
          direction="row"
          spacing={1.25}
          sx={{ alignItems: "center", color: "inherit", textDecoration: "none", minWidth: 0 }}
        >
          <GedureLogo animated height={28} />
          {current && (
            <>
              <Box aria-hidden sx={{ width: "1px", height: 20, bgcolor: "divider", flexShrink: 0 }} />
              <Typography component="span" noWrap sx={{ fontWeight: 600, fontSize: 15, color: "text.secondary" }}>
                {current.title}
              </Typography>
            </>
          )}
        </Stack>

        <Stack
          component="nav"
          aria-label="Navegación del panel"
          direction="row"
          spacing={1}
          sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", ml: 2 }}
        >
          {PANEL_NAV_ITEMS.map(({ to, label }) => {
            const isActive = activeNav?.to === to;
            return (
              <Box
                key={to}
                component={RouterLink}
                to={to}
                aria-current={isActive ? "page" : undefined}
                sx={{
                  px: 1.25,
                  py: 0.75,
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? "text.primary" : "text.secondary",
                  textDecoration: "none",
                  borderBottom: 2,
                  borderColor: isActive ? "primary.main" : "transparent",
                  transition: "color 0.16s ease, border-color 0.16s ease",
                  "&:hover": { color: "text.primary" },
                }}
              >
                {label}
              </Box>
            );
          })}
        </Stack>

        <Box sx={{ flexGrow: 1 }} />

        <Box data-tour="panel-notificaciones" sx={{ display: "inline-flex" }}>
          <NotificationsBell
            anchorEl={notifications?.anchorEl ?? null}
            open={Boolean(notifications?.open)}
            onOpen={onOpenNotifications}
            onClose={onCloseNotifications}
          />
        </Box>

        <IconButton
          id="cuenta-boton"
          data-tour="panel-cuenta"
          aria-label={`Cuenta de ${displayName}`}
          aria-haspopup="menu"
          aria-expanded={accountOpen}
          onClick={onOpenAccountMenu}
          sx={{ display: { xs: "none", md: "inline-flex" }, p: 0.5 }}
        >
          <Avatar
            aria-hidden
            sx={{
              width: 34,
              height: 34,
              fontSize: 13,
              fontWeight: 700,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.light}`,
            }}
          >
            {initials || <PersonOutlineIcon fontSize="small" />}
          </Avatar>
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}
