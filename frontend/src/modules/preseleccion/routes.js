import moduleRoute from "../../apps/moduleRoute";
import lazyPage from "../../router/lazyPage";

export default moduleRoute("preseleccion", [
  {
    index: true,
    lazy: lazyPage(() => import("./solicitudes/SolicitudesPage")),
  },
  {
    path: "convocatorias",
    lazy: lazyPage(() => import("./convocatorias/ConvocatoriasPage")),
  },
]);

export const publicRoutes = [
  {
    path: "preseleccion",
    lazy: lazyPage(() => import("./publico/PreseleccionPublicaPage")),
  },
  {
    path: "preseleccion/consultar",
    lazy: lazyPage(() => import("./publico/ConsultarSolicitudPage")),
  },
];
