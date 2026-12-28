import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

function makeEmitMutation(url, fallbackMsg) {
  return (builder) =>
    builder.mutation({
      query: ({ body }) => ({
        url,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) => (error ? [] : [{ type: "DocumentoOficial", id: "LIST" }]),
      onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          notify.success(data?.msg || fallbackMsg);
        } catch (err) {
          handleQueryError(err, dispatch, setError);
        }
      },
    });
}

export const emitirResumenFinal = makeEmitMutation(
  "/documentos/oficiales/resumen-final",
  "Resumen Final encolado.",
);

export const emitirNotasCertificadas = makeEmitMutation(
  "/documentos/oficiales/notas-certificadas",
  "Notas Certificadas emitidas.",
);

export const emitirConstanciaEstudios = makeEmitMutation(
  "/documentos/oficiales/constancia-estudios",
  "Constancia de Estudios emitida.",
);
