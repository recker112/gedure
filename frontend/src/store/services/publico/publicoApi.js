import { baseApi } from "../baseApi";

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );

export const publicoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicNoticias: builder.query({
      query: (params = {}) => ({
        url: "/publico/noticias",
        params: cleanParams(params),
      }),
      providesTags: (result) => [
        { type: "NoticiaPublica", id: "LIST" },
        ...(result?.data ?? []).map((item) => ({ type: "NoticiaPublica", id: item.slug })),
      ],
    }),
    getPublicNoticia: builder.query({
      query: (slug) => `/publico/noticias/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: "NoticiaPublica", id: slug }],
    }),
    sendContactoPublico: builder.mutation({
      query: (body) => ({
        url: "/publico/contacto",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useGetPublicNoticiasQuery,
  useGetPublicNoticiaQuery,
  useSendContactoPublicoMutation,
} = publicoApi;
