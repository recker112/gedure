/**
 * React
 */
import { useState } from "react";

/**
 * Hooks
 */
import { useIsDesktop } from "../theme/useIsDesktop";

/** Nada abierto. Constante para que cerrar dos veces no vuelva a renderizar. */
const CLOSED = { open: null, anchorEl: null };

/**
 * Estado unificado de los menús del panel (`ContainerGedure`): cajón de
 * navegación (`"menu"`) y cuenta (`"account"`). Un único `{ open, anchorEl }`
 * garantiza por construcción que como mucho haya uno abierto a la vez.
 *
 * Al cruzar el breakpoint `md` (`useIsDesktop`), todo se cierra durante el
 * render (patrón de React "ajustar estado cuando cambia un valor", sin efectos)
 * para que ningún menú reaparezca al volver ni el Drawer salte entre
 * `bottom` y `left`.
 */
export function useLayoutMenus() {
  const [menus, setMenus] = useState(CLOSED);
  const isDesktop = useIsDesktop();

  const [prevIsDesktop, setPrevIsDesktop] = useState(isDesktop);
  if (prevIsDesktop !== isDesktop) {
    setPrevIsDesktop(isDesktop);
    setMenus(CLOSED);
  }

  const closeIf = (name) => setMenus((current) => (current.open === name ? CLOSED : current));
  const openIn = (name, anchorEl = null) => setMenus({ open: name, anchorEl });

  const isOpen = (name) => menus.open === name;
  const surface = (name) => ({
    anchorEl: isOpen(name) ? menus.anchorEl : null,
    open: isOpen(name) && !menus.anchorEl,
  });

  return {
    menuOpen: isOpen("menu"),
    openMenu: () => setMenus((current) => (current.open === "menu" ? CLOSED : { open: "menu", anchorEl: null })),
    closeMenu: () => closeIf("menu"),

    account: surface("account"),
    openAccountMenu: (event) => openIn("account", isDesktop ? event.currentTarget : null),
    openAccountDrawer: () => openIn("account"),
    closeAccount: () => closeIf("account"),

    notifications: surface("notifications"),
    openNotificationsMenu: (event) => openIn("notifications", isDesktop ? event.currentTarget : null),
    closeNotifications: () => closeIf("notifications"),

    closeAll: () => setMenus(CLOSED),
  };
}
