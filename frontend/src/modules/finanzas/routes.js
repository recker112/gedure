/**
 * React Router
 */
import { redirect } from "react-router-dom";

/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import finanzas from "./config";

export default moduleRoute(finanzas.key, [
  { index: true, loader: () => redirect("configuracion") },
  { path: "configuracion", lazy: lazyPage(() => import("./configuracion/FinanzasConfigPage")) },
]);
