import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /estudiantes` — registra un estudiante (201).
 */
export const createEstudiante = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/estudiantes",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) =>
      error
        ? []
        : [
            { type: "Estudiante", id: "LIST" },
            { type: "Usuario", id: "LIST" },
            { type: "MisEstudiantes", id: "LIST" },
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
