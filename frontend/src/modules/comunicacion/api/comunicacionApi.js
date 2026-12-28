import { baseApi } from "../../../store/services/baseApi";
import { markTours, resetSeenTours } from "../../../store/reducers/tour/tourSlice";

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );

export const comunicacionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Comunicados (admin)
    getComunicados: builder.query({
      query: (params = {}) => ({ url: "/comunicacion/comunicados", params: cleanParams(params) }),
      providesTags: (result) => [
        { type: "Comunicado", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "Comunicado", id: item.id })),
      ],
    }),
    getComunicado: builder.query({
      query: (id) => `/comunicacion/comunicados/${id}`,
      providesTags: (_res, _err, id) => [{ type: "Comunicado", id }],
    }),
    createComunicado: builder.mutation({
      query: (body) => ({ url: "/comunicacion/comunicados", method: "POST", body }),
      invalidatesTags: [{ type: "Comunicado", id: "LIST" }],
    }),
    updateComunicado: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/comunicacion/comunicados/${id}`, method: "PUT", body }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Comunicado", id: "LIST" },
        { type: "Comunicado", id },
      ],
    }),
    deleteComunicado: builder.mutation({
      query: (id) => ({ url: `/comunicacion/comunicados/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Comunicado", id: "LIST" }],
    }),
    previewAudienciaComunicado: builder.mutation({
      query: (body) => ({ url: "/comunicacion/comunicados/preview-audiencia", method: "POST", body }),
    }),
    publicarComunicado: builder.mutation({
      query: (id) => ({ url: `/comunicacion/comunicados/${id}/publicar`, method: "POST" }),
      invalidatesTags: (_res, _err, id) => [
        { type: "Comunicado", id: "LIST" },
        { type: "Comunicado", id },
        "Cartelera",
      ],
    }),
    archivarComunicado: builder.mutation({
      query: (id) => ({ url: `/comunicacion/comunicados/${id}/archivar`, method: "POST" }),
      invalidatesTags: (_res, _err, id) => [
        { type: "Comunicado", id: "LIST" },
        { type: "Comunicado", id },
        "Cartelera",
      ],
    }),
    getComunicadoLecturas: builder.query({
      query: ({ id, ...params }) => ({
        url: `/comunicacion/comunicados/${id}/lecturas`,
        params: cleanParams(params),
      }),
      providesTags: (_res, _err, { id }) => [{ type: "Comunicado", id: `LECTURAS-${id}` }],
    }),

    // Noticias (admin)
    getAdminNoticias: builder.query({
      query: (params = {}) => ({ url: "/comunicacion/noticias", params: cleanParams(params) }),
      providesTags: (result) => [
        { type: "Noticia", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "Noticia", id: item.id })),
      ],
    }),
    getAdminNoticia: builder.query({
      query: (id) => `/comunicacion/noticias/${id}`,
      providesTags: (_res, _err, id) => [{ type: "Noticia", id }],
    }),
    createNoticia: builder.mutation({
      query: (body) => ({ url: "/comunicacion/noticias", method: "POST", body }),
      invalidatesTags: [{ type: "Noticia", id: "LIST" }, "NoticiaPublica", "Cartelera"],
    }),
    updateNoticia: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/comunicacion/noticias/${id}`, method: "PUT", body }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Noticia", id: "LIST" },
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    deleteNoticia: builder.mutation({
      query: (id) => ({ url: `/comunicacion/noticias/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Noticia", id: "LIST" }, "NoticiaPublica", "Cartelera"],
    }),
    publicarNoticia: builder.mutation({
      query: (id) => ({ url: `/comunicacion/noticias/${id}/publicar`, method: "POST" }),
      invalidatesTags: (_res, _err, id) => [
        { type: "Noticia", id: "LIST" },
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    archivarNoticia: builder.mutation({
      query: (id) => ({ url: `/comunicacion/noticias/${id}/archivar`, method: "POST" }),
      invalidatesTags: (_res, _err, id) => [
        { type: "Noticia", id: "LIST" },
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    subirPortadaNoticia: builder.mutation({
      query: ({ id, file }) => {
        const body = new FormData();
        body.append("imagen", file);
        return { url: `/comunicacion/noticias/${id}/portada`, method: "POST", body };
      },
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Noticia", id: "LIST" },
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    eliminarPortadaNoticia: builder.mutation({
      query: (id) => ({ url: `/comunicacion/noticias/${id}/portada`, method: "DELETE" }),
      invalidatesTags: (_res, _err, id) => [
        { type: "Noticia", id: "LIST" },
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    agregarImagenNoticia: builder.mutation({
      query: ({ id, file, pie }) => {
        const body = new FormData();
        body.append("imagen", file);
        if (pie) body.append("pie", pie);
        return { url: `/comunicacion/noticias/${id}/imagenes`, method: "POST", body };
      },
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    reordenarImagenesNoticia: builder.mutation({
      query: ({ id, imagenes }) => ({
        url: `/comunicacion/noticias/${id}/imagenes/orden`,
        method: "PATCH",
        body: { imagenes },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),
    eliminarImagenNoticia: builder.mutation({
      query: ({ id, imagenId }) => ({
        url: `/comunicacion/noticias/${id}/imagenes/${imagenId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Noticia", id },
        "NoticiaPublica",
        "Cartelera",
      ],
    }),

    // Soporte (admin)
    getSoporteReportes: builder.query({
      query: (params = {}) => ({ url: "/comunicacion/soporte", params: cleanParams(params) }),
      providesTags: (result) => [
        { type: "Soporte", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "Soporte", id: item.id })),
      ],
    }),
    getSoporteReporte: builder.query({
      query: (id) => `/comunicacion/soporte/${id}`,
      providesTags: (_res, _err, id) => [{ type: "Soporte", id }],
    }),
    updateSoporteReporte: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/comunicacion/soporte/${id}`, method: "PATCH", body }),
      invalidatesTags: (_res, _err, { id }) => [
        { type: "Soporte", id: "LIST" },
        { type: "Soporte", id },
      ],
    }),

    // Cartelera interna
    getCarteleraComunicados: builder.query({
      query: (params = {}) => ({
        url: "/comunicacion/cartelera/comunicados",
        params: cleanParams(params),
      }),
      providesTags: [{ type: "Cartelera", id: "COMUNICADOS" }],
    }),
    getCarteleraComunicado: builder.query({
      query: (id) => `/comunicacion/cartelera/comunicados/${id}`,
      providesTags: (_res, _err, id) => [{ type: "Cartelera", id: `COM-${id}` }],
      async onQueryStarted(_id, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(baseApi.util.invalidateTags([{ type: "Cartelera", id: "COMUNICADOS" }]));
        } catch {
          // Silencioso: el componente muestra el error si falla la lectura.
        }
      },
    }),
    getCarteleraNoticias: builder.query({
      query: (params = {}) => ({
        url: "/comunicacion/cartelera/noticias",
        params: cleanParams(params),
      }),
      providesTags: [{ type: "Cartelera", id: "NOTICIAS" }],
    }),
    getCarteleraNoticia: builder.query({
      query: (slug) => `/comunicacion/cartelera/noticias/${encodeURIComponent(slug)}`,
      providesTags: (_res, _err, slug) => [{ type: "Cartelera", id: `NOT-${slug}` }],
    }),

    // Ayuda interna
    getMisReportesAyuda: builder.query({
      query: (params = {}) => ({ url: "/ayuda/reportes", params: cleanParams(params) }),
      providesTags: [{ type: "Soporte", id: "MIS-REPORTES" }],
    }),
    createReporteAyuda: builder.mutation({
      query: (body) => ({ url: "/ayuda/reportes", method: "POST", body }),
      invalidatesTags: [
        { type: "Soporte", id: "MIS-REPORTES" },
        { type: "Soporte", id: "LIST" },
      ],
    }),

    // Guías interactivas (tours)
    saveTours: builder.mutation({
      query: (tours) => ({
        url: "/cuenta/tours",
        method: "PUT",
        body: { tours },
      }),
      async onQueryStarted(tours, { dispatch, queryFulfilled }) {
        dispatch(markTours(tours));
        try {
          await queryFulfilled;
        } catch {
          // No bloqueamos el cierre local de la guía si falla la red.
        }
      },
    }),
    resetTours: builder.mutation({
      query: () => ({
        url: "/cuenta/tours",
        method: "DELETE",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(resetSeenTours());
        } catch {
          // El llamador notifica el error.
        }
      },
    }),
  }),
});

export const {
  useGetComunicadosQuery,
  useGetComunicadoQuery,
  useCreateComunicadoMutation,
  useUpdateComunicadoMutation,
  useDeleteComunicadoMutation,
  usePreviewAudienciaComunicadoMutation,
  usePublicarComunicadoMutation,
  useArchivarComunicadoMutation,
  useGetComunicadoLecturasQuery,
  useGetAdminNoticiasQuery,
  useGetAdminNoticiaQuery,
  useCreateNoticiaMutation,
  useUpdateNoticiaMutation,
  useDeleteNoticiaMutation,
  usePublicarNoticiaMutation,
  useArchivarNoticiaMutation,
  useSubirPortadaNoticiaMutation,
  useEliminarPortadaNoticiaMutation,
  useAgregarImagenNoticiaMutation,
  useReordenarImagenesNoticiaMutation,
  useEliminarImagenNoticiaMutation,
  useGetSoporteReportesQuery,
  useGetSoporteReporteQuery,
  useUpdateSoporteReporteMutation,
  useGetCarteleraComunicadosQuery,
  useGetCarteleraComunicadoQuery,
  useGetCarteleraNoticiasQuery,
  useGetCarteleraNoticiaQuery,
  useGetMisReportesAyudaQuery,
  useCreateReporteAyudaMutation,
  useSaveToursMutation,
  useResetToursMutation,
} = comunicacionApi;
