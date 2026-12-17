/**
 * Router
 */
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import usuarios from "./config";

export default moduleRoute(usuarios.key, [
  { index: true, lazy: lazyPage(() => import("./UsuariosPage")) },
]);
