/**
 * Hooks
 */
import { useCanAccess } from "../../hooks/auth/useCanAccess";
import { useSessionUser } from "../../hooks/auth/useSessionUser";

/**
 * Modules
 */
import { modules } from "../../apps/registry";
import { buildPanelMenu } from "./panelMenu";

/** Menú del panel visible para la sesión actual (ver ./panelMenu.js). */
export function usePanelMenu() {
  const can = useCanAccess();
  const user = useSessionUser();

  return buildPanelMenu(Object.values(modules), can, user);
}
