/**
 * React
 */
import { createElement } from "react";

/**
 * Router
 */
import { AuthProtect } from "../../components/routers/Routers";
import lazyPage from "../../router/lazyPage";
import moduleRoute from "../../apps/moduleRoute";
import academico from "./config";

export default moduleRoute(academico.key, [
  { index: true, lazy: lazyPage(() => import("./periodos/PeriodosPage")) },
  {
    element: createElement(AuthProtect, { permission: "academico.periodo.update" }),
    children: [
      { path: "periodos/:id/transicion", lazy: lazyPage(() => import("./periodos/TransicionPage")) },
    ],
  },
  { path: "planes", lazy: lazyPage(() => import("./planes/PlanesPage")) },
  {
    path: "secciones",
    children: [
      { index: true, lazy: lazyPage(() => import("./secciones/SeccionesPage")) },
      { path: ":id", lazy: lazyPage(() => import("./secciones/SeccionPage")) },
    ],
  },
]);
