/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import finanzas from "./config";

export default moduleRoute(finanzas.key, [
  { index: true, lazy: lazyPage(() => import("./deudas/DeudasYLotesPage")) },
  { path: "configuracion", lazy: lazyPage(() => import("./configuracion/FinanzasConfigPage")) },
]);
