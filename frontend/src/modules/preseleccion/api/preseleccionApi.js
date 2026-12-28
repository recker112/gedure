import { baseApi } from "../../../store/services/baseApi";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../store/services/fileResponse";

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );

export const preseleccionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Público
    getPreseleccionActiva: builder.query({
      query: () => "/publico/preseleccion/activa",
      providesTags: ["PreseleccionPublica"],
      transformResponse: (res) => res?.data ?? null,
    }),
    createSolicitudPublica: builder.mutation({
      query: (body) => ({
        url: "/publico/preseleccion/solicitudes",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "SolicitudPreseleccion", id: "LIST" }],
    }),
    consultarSolicitudPublica: builder.mutation({
      query: (body) => ({
        url: "/publico/preseleccion/consultar",
        method: "POST",
        body,
      }),
    }),

    // Convocatorias (admin)
    getConvocatorias: builder.query({
      query: (params = {}) => ({
        url: "/preseleccion/convocatorias",
        params: cleanParams(params),
      }),
      providesTags: (result) => [
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "ConvocatoriaPreseleccion", id: item.id })),
      ],
    }),
    getConvocatoria: builder.query({
      query: (id) => `/preseleccion/convocatorias/${id}`,
      providesTags: (_res, _err, id) => [{ type: "ConvocatoriaPreseleccion", id }],
    }),
    createConvocatoria: builder.mutation({
      query: (body) => ({
        url: "/preseleccion/convocatorias",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "ConvocatoriaPreseleccion", id: "LIST" }, "PreseleccionPublica"],
    }),
    updateConvocatoria: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/convocatorias/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
        { type: "ConvocatoriaPreseleccion", id },
        "PreseleccionPublica",
      ],
    }),
    abrirConvocatoria: builder.mutation({
      query: (id) => ({
        url: `/preseleccion/convocatorias/${id}/abrir`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, id) => [
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
        { type: "ConvocatoriaPreseleccion", id },
        "PreseleccionPublica",
      ],
    }),
    cerrarConvocatoria: builder.mutation({
      query: (id) => ({
        url: `/preseleccion/convocatorias/${id}/cerrar`,
        method: "POST",
      }),
      invalidatesTags: (_res, _err, id) => [
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
        { type: "ConvocatoriaPreseleccion", id },
        "PreseleccionPublica",
      ],
    }),
    deleteConvocatoria: builder.mutation({
      query: (id) => ({
        url: `/preseleccion/convocatorias/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "ConvocatoriaPreseleccion", id: "LIST" }, "PreseleccionPublica"],
    }),

    // Solicitudes (admin)
    getSolicitudes: builder.query({
      query: (params = {}) => ({
        url: "/preseleccion/solicitudes",
        params: cleanParams(params),
      }),
      providesTags: (result) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "SolicitudPreseleccion", id: item.id })),
      ],
    }),
    getSolicitud: builder.query({
      query: (id) => `/preseleccion/solicitudes/${id}`,
      providesTags: (_res, _err, id) => [{ type: "SolicitudPreseleccion", id }],
    }),
    updateSolicitud: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/solicitudes/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "SolicitudPreseleccion", id },
      ],
    }),
    cambiarEstadoSolicitud: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/solicitudes/${id}/estado`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "SolicitudPreseleccion", id },
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
      ],
    }),
    citarSolicitud: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/solicitudes/${id}/citar`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "SolicitudPreseleccion", id },
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
      ],
    }),
    rechazarSolicitud: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/solicitudes/${id}/rechazar`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "SolicitudPreseleccion", id },
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
      ],
    }),
    aceptarSolicitud: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/preseleccion/solicitudes/${id}/aceptar`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "SolicitudPreseleccion", id },
        "ConvocatoriaPreseleccion",
        "Usuario",
        "Estudiante",
        "Inscripcion",
        "Seccion",
      ],
    }),
    deleteSolicitud: builder.mutation({
      query: (id) => ({
        url: `/preseleccion/solicitudes/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "SolicitudPreseleccion", id: "LIST" },
        { type: "ConvocatoriaPreseleccion", id: "LIST" },
      ],
    }),
    exportarSolicitudes: builder.mutation({
      query: (params = {}) => ({
        url: "/preseleccion/solicitudes/exportar",
        method: "GET",
        params: cleanParams(params),
        responseHandler: createObjectUrlResponseHandler("No se pudo exportar el archivo"),
      }),
      onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
        try {
          await queryFulfilled;
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    }),
  }),
});

export const {
  useGetPreseleccionActivaQuery,
  useCreateSolicitudPublicaMutation,
  useConsultarSolicitudPublicaMutation,
  useGetConvocatoriasQuery,
  useGetConvocatoriaQuery,
  useCreateConvocatoriaMutation,
  useUpdateConvocatoriaMutation,
  useAbrirConvocatoriaMutation,
  useCerrarConvocatoriaMutation,
  useDeleteConvocatoriaMutation,
  useGetSolicitudesQuery,
  useGetSolicitudQuery,
  useUpdateSolicitudMutation,
  useCambiarEstadoSolicitudMutation,
  useCitarSolicitudMutation,
  useRechazarSolicitudMutation,
  useAceptarSolicitudMutation,
  useDeleteSolicitudMutation,
  useExportarSolicitudesMutation,
} = preseleccionApi;
