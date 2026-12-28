import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /estudiantes/{id}/representantes` — vincula un representante.
 */
export const vincularRepresentante = (builder) =>
  builder.mutation({
    query: ({ estudianteId, body }) => ({
      url: `/estudiantes/${estudianteId}/representantes`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error, { estudianteId, body }) =>
      error
        ? []
        : [
            { type: "Estudiante", id: Number(estudianteId) },
            { type: "Estudiante", id: "LIST" },
            { type: "Usuario", id: Number(body?.user_id) },
            { type: "Usuario", id: "LIST" },
            { type: "Actividad", id: Number(body?.user_id) },
            { type: "MisEstudiantes", id: "LIST" },
            "MisFinanzas",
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
