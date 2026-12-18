import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /documentos/boletas/inscripciones/:inscripcionId` — genera o actualiza la boleta individual. */
export const generarBoletaIndividual = (builder) =>
  builder.mutation({
    query: ({ inscripcionId, lapso_hasta, observacion }) => ({
      url: `/documentos/boletas/inscripciones/${inscripcionId}`,
      method: "POST",
      body: {
        lapso_hasta,
        observacion: observacion || null,
      },
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error ? [] : [{ type: "Boleta", id: Number(seccionId) }],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Boleta generada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
