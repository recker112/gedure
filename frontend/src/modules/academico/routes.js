/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import academico from "./config";

export default moduleRoute(academico.key, [
  { index: true, lazy: lazyPage(() => import("./periodos/PeriodosPage")) },
  { path: "planes", lazy: lazyPage(() => import("./planes/PlanesPage")) },
]);
