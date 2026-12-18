import { baseApi } from "../../store/services/baseApi";

/**
 * API del módulo Mis estudiantes (`/mis-estudiantes`, `/mis-estudiantes/{id}`,
 * `/mis-estudiantes/{id}/notas`), inyectada sobre la única `baseApi` de RTK Query.
 */
export const misEstudiantesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMisEstudiantes: builder.query({
      query: () => "/mis-estudiantes",
      transformResponse: (res) => res?.data ?? [],
      providesTags: (list = []) => [
        ...list.map((item) => ({ type: "MisEstudiantes", id: Number(item.id) })),
        { type: "MisEstudiantes", id: "LIST" },
      ],
    }),
    getMiEstudiante: builder.query({
      query: (id) => `/mis-estudiantes/${id}`,
      transformResponse: (res) => res?.data ?? null,
      providesTags: (_result, _error, id) => [{ type: "MisEstudiantes", id: Number(id) }],
    }),
    getMiEstudianteNotas: builder.query({
      query: ({ id, periodo_escolar_id }) => {
        const qs = periodo_escolar_id ? `?periodo_escolar_id=${periodo_escolar_id}` : "";
        return `/mis-estudiantes/${id}/notas${qs}`;
      },
      transformResponse: (res) => res?.data ?? null,
      providesTags: (_result, _error, { id }) => [
        { type: "MisEstudiantes", id: `NOTAS-${id}` },
        "Nota",
      ],
    }),
  }),
});

export const {
  useGetMisEstudiantesQuery,
  useGetMiEstudianteQuery,
  useGetMiEstudianteNotasQuery,
} = misEstudiantesApi;
