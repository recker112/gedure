import moduleRoute from "../../apps/moduleRoute";
import lazyPage from "../../router/lazyPage";

export default moduleRoute("comunicacion", [
  {
    index: true,
    lazy: lazyPage(() => import("./comunicados/ComunicadosPage")),
  },
  {
    path: "noticias",
    lazy: lazyPage(() => import("./noticias/NoticiasPage")),
  },
  {
    path: "soporte",
    lazy: lazyPage(() => import("./soporte/SoportePage")),
  },
]);
