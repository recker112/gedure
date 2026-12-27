/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import misFinanzas from "./config";

export default moduleRoute(misFinanzas.key, [
  { index: true, lazy: lazyPage(() => import("./MisFinanzasPage")) },
]);
