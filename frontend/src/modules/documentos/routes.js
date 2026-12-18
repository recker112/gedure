/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import documentos from "./config";

export default moduleRoute(documentos.key, [
  { index: true, lazy: lazyPage(() => import("./boletas/BoletasPage")) },
  { path: "plantillas", lazy: lazyPage(() => import("./plantillas/PlantillasPage")) },
  { path: "plantel", lazy: lazyPage(() => import("./plantel/PlantelPage")) },
]);
