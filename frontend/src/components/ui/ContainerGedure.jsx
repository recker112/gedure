/**
 * React
 */
import { Outlet } from "react-router-dom";

/**
 * MUI
 */
import Container from "@mui/material/Container";

/**
 * Components
 */
import SkipLink from "./SkipLink";
import PanelAppBar from "../../core/panel/PanelAppBar";
import PanelDrawer, { PANEL_DRAWER_ID } from "../../core/panel/PanelDrawer";
import PanelBottomNav from "../../core/panel/PanelBottomNav";
import AccountMenu from "../../core/panel/AccountMenu";
import { useLayoutMenus } from "../../hooks/layout/useLayoutMenus";
import { useAutoTours } from "../../hooks/tour/useAutoTours";
import EchoStatus from "../../realtime/EchoStatus";
import RealtimeBridge from "../../realtime/RealtimeBridge";
import TourMount from "../tour/TourMount";

/**
 * Carcasa del panel (ruta layout bajo AuthLayout):
 * - AppBar sticky arriba (`PanelAppBar`)
 * - Cajón contextual de navegación (`PanelDrawer`: izquierda en escritorio,
 *   hoja inferior deslizable en móvil)
 * - Menú de cuenta adaptable (`AccountMenu`: Popover en escritorio, hoja
 *   inferior en móvil)
 * - `<Container component="main">` con `<Outlet />`
 * - Barra inferior móvil (`PanelBottomNav`, solo `< md`)
 *
 * El estado exclusivo de menú y cuenta vive en `useLayoutMenus()`.
 */
export default function ContainerGedure() {
  const menus = useLayoutMenus();
  useAutoTours();

  return (
    <>
      <RealtimeBridge />
      <EchoStatus />
      <TourMount />
      <SkipLink href="#contenido">Saltar al contenido</SkipLink>
      <PanelAppBar
        menuOpen={menus.menuOpen}
        menuId={PANEL_DRAWER_ID}
        onOpenMenu={menus.openMenu}
        onOpenAccountMenu={menus.openAccountMenu}
        accountOpen={Boolean(menus.account.anchorEl || menus.account.open)}
        notifications={menus.notifications}
        onOpenNotifications={menus.openNotificationsMenu}
        onCloseNotifications={menus.closeNotifications}
      />
      <PanelDrawer open={menus.menuOpen} onOpen={menus.openMenu} onClose={menus.closeMenu} />
      <AccountMenu
        anchorEl={menus.account.anchorEl}
        open={menus.account.open}
        onClose={menus.closeAccount}
      />
      <Container
        component="main"
        id="contenido"
        tabIndex={-1}
        disableGutters
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          overflowX: "clip",
          "& > *": { minWidth: 0 },
          px: 2,
          py: { xs: 2.5, md: 4 },
          outline: "none",
        }}
      >
        <Outlet />
      </Container>
      <PanelBottomNav onOpenMenu={menus.openMenu} onOpenAccountMenu={menus.openAccountDrawer} />
    </>
  );
}
