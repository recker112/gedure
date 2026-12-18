import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/secciones/:seccionId/inscripciones/ordenar-lista` — ordena alfabéticamente. */
export const ordenarListaSeccion = (builder) =>
  builder.mutation({
    query: (seccionId) => ({
      url: `/academico/secciones/${seccionId}/inscripciones/ordenar-lista`,
      method: "POST",
    }),
    invalidatesTags: (_result, error, seccionId) =>
      error
        ? []
        : [
            { type: "Seccion", id: Number(seccionId) },
            { type: "Inscripcion", id: `SECCION_${seccionId}` },
            "Nota",
            "Cuaderno",
            { type: "Sabana", id: Number(seccionId) },
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
