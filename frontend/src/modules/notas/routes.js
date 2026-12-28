/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import notas from "./config";

export default moduleRoute(notas.key, [
  { index: true, lazy: lazyPage(() => import("./carga/NotasPage")) },
  {
    path: "secciones/:seccionId/materias/:materiaId",
    lazy: lazyPage(() => import("./carga/PlanillaCargaPage")),
  },
  {
    path: "secciones/:seccionId/sabana",
    lazy: lazyPage(() => import("./sabana/SabanaPage")),
  },
]);
