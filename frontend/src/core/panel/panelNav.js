/**
 * Icons
 */
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";

/**
 * Components
 */
import { PANEL_PATH } from "../../components/routers/Routers";

/**
 * Destinos fijos de la barra del panel (escritorio y barra inferior móvil).
 * Los del AppBar pintan todos; la barra inferior solo los marcados con
 * `bottomNav: true`, compartiendo sitio con "Menú" y "Cuenta".
 */
export const PANEL_NAV_ITEMS = [
  { to: PANEL_PATH, label: "Inicio", icon: HomeOutlinedIcon, bottomNav: true },
];

/**
 * Comprueba si `to` es el destino activo. `/gedure` (Inicio) solo coincide
 * consigo mismo; cualquier otra ruta coincide también con sus subrutas.
 */
export function isPanelNavActive(pathname, to) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (to === PANEL_PATH) return clean === PANEL_PATH;
  return clean === to || clean.startsWith(`${to}/`);
}

/**
 * Destino activo más específico (el `to` más largo) de una lista de items.
 */
export function activePanelNavItem(pathname, items) {
  return items
    .filter((item) => isPanelNavActive(pathname, item.to))
    .reduce((best, item) => (!best || item.to.length > best.to.length ? item : best), undefined);
}
