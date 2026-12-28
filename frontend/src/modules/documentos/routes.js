/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import documentos from "./config";

export default moduleRoute(documentos.key, [
  { index: true, lazy: lazyPage(() => import("./boletas/BoletasPage")) },
  { path: "oficiales", lazy: lazyPage(() => import("./oficiales/DocumentosOficialesPage")) },
  { path: "plantillas", lazy: lazyPage(() => import("./plantillas/PlantillasPage")) },
  { path: "plantel", lazy: lazyPage(() => import("./plantel/PlantelPage")) },
]);
