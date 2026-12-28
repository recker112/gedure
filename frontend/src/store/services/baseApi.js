import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./ReduxDefault";

/**
 * La ÚNICA API de RTK Query de Gedure (un reducer y un middleware en
 * store.js). Cada dominio le añade sus endpoints con `baseApi.injectEndpoints`
 * (`store/services/auth/AuthApi.js`, `modules/<m>/<m>Api.js`), así los tags
 * son comunes y un módulo puede invalidar lo que provee otro sin despachar
 * nada a mano.
 *
 * `tagTypes`: TODOS los tipos de caché de la app viven aquí (un módulo nuevo
 * añade los suyos al crear su API).
 *
 * Al cerrar sesión (`logoutApp`) store.js descarta toda su caché con
 * `baseApi.util.resetApiState()`.
 */
export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery,
  tagTypes: [
    "Usuario",
    "Rol",
    "Permiso",
    "Actividad",
    "Estudiante",
    "MisEstudiantes",
    "Importacion",
    "Periodo",
    "PlanEstudio",
    "Materia",
    "Seccion",
    "Inscripcion",
    "Nota",
    "Cuaderno",
    "Sabana",
    "Plantel",
    "Boleta",
    "PlantillaDocumento",
    "DocumentoOficial",
    "FinanzasConfig",
    "TasaBcv",
    "ConceptoCobro",
    "Deuda",
    "DeudaLote",
    "Monedero",
    "Morosidad",
    "MisFinanzas",
    "CuentaBancaria",
    "PagoReportado",
    "ConciliacionBancaria",
    "MovimientoBancario",
    "MisPagos",
    "Notificacion",
    "Noticia",
    "NoticiaPublica",
    "Comunicado",
    "Cartelera",
    "Soporte",
    "Cuenta",
    "Sesion",
    "ConvocatoriaPreseleccion",
    "SolicitudPreseleccion",
    "PreseleccionPublica",
  ],
  endpoints: () => ({}),
});
