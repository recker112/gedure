import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /documentos/boletas/secciones/:seccionId/lotes` — encola boletas PDF para la sección (202). */
export const encolarLoteSeccion = (builder) =>
  builder.mutation({
    query: ({ seccionId, lapso_hasta, observacion, publicar_al_terminar }) => ({
      url: `/documentos/boletas/secciones/${seccionId}/lotes`,
      method: "POST",
      body: {
        lapso_hasta,
        observacion: observacion || null,
        publicar_al_terminar: Boolean(publicar_al_terminar),
      },
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error ? [] : [{ type: "Boleta", id: Number(seccionId) }],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Lote de boletas encolado.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
