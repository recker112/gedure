import { baseApi } from "../../store/services/baseApi";
import { handleQueryError } from "../../store/services/ReduxDefault";

/**
 * API del módulo Mis estudiantes (`/mis-estudiantes`, `/mis-estudiantes/{id}`,
 * `/mis-estudiantes/{id}/notas`, `/mis-estudiantes/{id}/boletas`).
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
        { type: "Boleta", id: "LIST" },
      ],
    }),
    getMiEstudianteBoletas: builder.query({
      query: (id) => `/mis-estudiantes/${id}/boletas`,
      transformResponse: (res) => res?.data ?? [],
      providesTags: (_result, _error, id) => [
        { type: "MisEstudiantes", id: `BOLETAS-${id}` },
        { type: "Boleta", id: "LIST" },
      ],
    }),
    descargarMiEstudianteBoleta: builder.mutation({
      query: ({ estudianteId, boletaId, inline = false }) => ({
        url: `/mis-estudiantes/${estudianteId}/boletas/${boletaId}/descargar${inline ? "?inline=1" : ""}`,
        method: "GET",
        responseHandler: async (response) => {
          if (!response.ok) {
            const text = await response.text();
            try {
              return JSON.parse(text);
            } catch {
              return { msg: "No se pudo descargar la boleta." };
            }
          }
          return response.blob();
        },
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
  useGetMisEstudiantesQuery,
  useGetMiEstudianteQuery,
  useGetMiEstudianteNotasQuery,
  useGetMiEstudianteBoletasQuery,
  useDescargarMiEstudianteBoletaMutation,
} = misEstudiantesApi;
