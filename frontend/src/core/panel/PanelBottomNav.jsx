/**
 * React Router
 */
import { Link as RouterLink, useLocation } from "react-router-dom";

/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import GlobalStyles from "@mui/material/GlobalStyles";
import Paper from "@mui/material/Paper";
import MenuIcon from "@mui/icons-material/Menu";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";

/**
 * Components
 */
import { useSessionUser } from "../../hooks/auth/useSessionUser";
import { initialsOf } from "../../hooks/auth/useSessionNav";
import { activePanelNavItem, PANEL_NAV_ITEMS } from "./panelNav";

const BOTTOM_ITEMS = PANEL_NAV_ITEMS.filter((item) => item.bottomNav);
const MENU_VALUE = "menu";
const ACCOUNT_VALUE = "account";

/**
 * Alto que la barra ocupa en el borde inferior (56px + zona segura iOS).
 * Se publica en `--gd-bottom-nav-offset` por debajo de `md` para que el
 * Toaster de Sonner (App.jsx) nunca la tape. Cuando un Dialog o Drawer modal
 * está abierto en móvil, la barra queda cubierta y el offset vuelve al margen
 * natural del borde inferior (solo zona segura).
 */
const bottomNavOffset = (theme) => ({
  ":root": {
    "--gd-bottom-nav-offset": "calc(56px + env(safe-area-inset-bottom, 0px))",
    [theme.breakpoints.up("md")]: {
      "--gd-bottom-nav-offset": "0px",
    },
  },
  [theme.breakpoints.down("md")]: {
    ":root:has(.MuiDialog-root:not(.MuiModal-hidden), .MuiDrawer-modal:not(.MuiModal-hidden))": {
      "--gd-bottom-nav-offset": "env(safe-area-inset-bottom, 0px)",
    },
  },
});

/**
 * Barra de navegación inferior móvil: solo visible
 * por debajo de `md`, sticky al fondo sobre `background.appbar`. El destino
 * activo sale de la URL (`activePanelNavItem`). "Menú" y "Cuenta" son botones
 * que comparten el estado de `useLayoutMenus()` con el AppBar.
 */
export default function PanelBottomNav({ onOpenMenu, onOpenAccountMenu }) {
  const { pathname } = useLocation();
  const { name, username } = useSessionUser();
  const active = activePanelNavItem(pathname, BOTTOM_ITEMS);
  const initials = initialsOf(name || username);

  return (
    <Paper
      component="nav"
      aria-label="Navegación principal"
      elevation={0}
      square
      sx={(theme) => ({
        display: { md: "none" },
        position: "sticky",
        bottom: 0,
        zIndex: theme.zIndex.appBar,
        bgcolor: "background.appbar",
        borderTop: 1,
        borderColor: "divider",
        pb: "env(safe-area-inset-bottom)",
        pl: "env(safe-area-inset-left)",
        pr: "env(safe-area-inset-right)",
      })}
    >
      <GlobalStyles styles={bottomNavOffset} />
      <BottomNavigation
        showLabels
        value={active?.to ?? false}
        sx={{ bgcolor: "transparent" }}
      >
        {BOTTOM_ITEMS.map(({ to, label, icon: Icon }) => (
          <BottomNavigationAction
            key={to}
            component={RouterLink}
            to={to}
            value={to}
            label={label}
            icon={<Icon />}
            aria-current={active?.to === to ? "page" : undefined}
          />
        ))}
        <BottomNavigationAction
          value={MENU_VALUE}
          label="Menú"
          data-tour="panel-menu-mobile"
          icon={<MenuIcon />}
          onClick={onOpenMenu}
        />
        <BottomNavigationAction
          value={ACCOUNT_VALUE}
          label="Cuenta"
          data-tour="panel-cuenta-mobile"
          aria-label="Cuenta de usuario"
          icon={
            <Avatar
              aria-hidden
              sx={{
                width: 24,
                height: 24,
                fontSize: 10.5,
                fontWeight: 700,
                bgcolor: "primary.main",
                color: "primary.contrastText",
                boxShadow: (theme) => `0 0 0 1.5px ${theme.palette.primary.light}`,
              }}
            >
              {initials || <PersonOutlineIcon sx={{ fontSize: 15 }} />}
            </Avatar>
          }
          onClick={onOpenAccountMenu}
        />
      </BottomNavigation>
    </Paper>
  );
}
