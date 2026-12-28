import { baseApi } from "../../../../store/services/baseApi";

/**
 * `GET /importaciones/{id}` — estado, resumen y error general de una importación.
 *
 * Mientras el asistente sondea (`pollingInterval: 2000`), si el estado pasa de
 * `aplicando` a `completada`, invalida las listas de usuarios y estudiantes
 * (docs/fases/fase-1-usuarios.md §5.7) y las filas/historial de la importación.
 */
export const getImportacion = (builder) =>
  builder.query({
    query: (id) => `/importaciones/${id}`,
    transformResponse: (response) => response?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "Importacion", id }],
    onQueryStarted: async (id, { dispatch, getState, queryFulfilled }) => {
      const prev = baseApi.endpoints.getImportacion?.select(id)(getState())?.data;
      try {
        const { data: next } = await queryFulfilled;
        if (!prev || !next || prev.estado === next.estado) return;

        if (next.estado === "completada") {
          dispatch(
            baseApi.util.invalidateTags([
              { type: "Usuario", id: "LIST" },
              { type: "Estudiante", id: "LIST" },
              { type: "Importacion", id: `FILAS-${id}` },
              { type: "Importacion", id: "LIST" },
            ]),
          );
        } else if (next.estado === "validada" || next.estado === "fallida") {
          dispatch(
            baseApi.util.invalidateTags([
              { type: "Importacion", id: `FILAS-${id}` },
              { type: "Importacion", id: "LIST" },
            ]),
          );
        }
      } catch {
        // Error de red/HTTP manejado por la pantalla vía `LoadError`.
      }
    },
  });
