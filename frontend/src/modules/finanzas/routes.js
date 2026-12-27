/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import finanzas from "./config";

export default moduleRoute(finanzas.key, [
  { index: true, lazy: lazyPage(() => import("./deudas/DeudasYLotesPage")) },
  { path: "pagos", lazy: lazyPage(() => import("./pagos/PagosYConciliacionPage")) },
  { path: "monederos", lazy: lazyPage(() => import("./monederos/MonederosPage")) },
  { path: "morosidad", lazy: lazyPage(() => import("./morosidad/MorosidadPage")) },
  { path: "configuracion", lazy: lazyPage(() => import("./configuracion/FinanzasConfigPage")) },
]);
