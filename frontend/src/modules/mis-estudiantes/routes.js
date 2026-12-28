/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import misEstudiantes from "./config";

export default moduleRoute(misEstudiantes.key, [
  { index: true, lazy: lazyPage(() => import("./MisEstudiantesPage")) },
  { path: ":id", lazy: lazyPage(() => import("./MiEstudiantePage")) },
]);
