import { baseApi } from "../../store/services/baseApi";

/**
 * API del módulo Mis estudiantes (`/mis-estudiantes`, `/mis-estudiantes/{id}`),
 * inyectada sobre la única `baseApi` de RTK Query.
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
  }),
});

export const { useGetMisEstudiantesQuery, useGetMiEstudianteQuery } = misEstudiantesApi;
