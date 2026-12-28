import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

function makePublishMutation({ url, fallbackMsg, tags }) {
  return (builder) =>
    builder.mutation({
      query: (arg) => ({
        url: url(arg),
        method: "POST",
      }),
      invalidatesTags: (_result, error, arg) => (error ? [] : tags(arg)),
      onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          notify.success(data?.msg || fallbackMsg);
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    });
}

const seccionTags = (seccionId) => [{ type: "Boleta", id: Number(seccionId) }];
const periodoTags = () => [{ type: "Boleta", id: "LIST" }];
const individualTags = ({ seccionId }) => [
  { type: "Boleta", id: seccionId ? Number(seccionId) : "LIST" },
];

export const publicarBoletasSeccion = makePublishMutation({
  url: (seccionId) => `/documentos/boletas/secciones/${seccionId}/publicar`,
  fallbackMsg: "Boletas de la sección publicadas.",
  tags: seccionTags,
});

export const despublicarBoletasSeccion = makePublishMutation({
  url: (seccionId) => `/documentos/boletas/secciones/${seccionId}/despublicar`,
  fallbackMsg: "Boletas de la sección despublicadas.",
  tags: seccionTags,
});

export const publicarBoletasPeriodo = makePublishMutation({
  url: (periodoId) => `/documentos/boletas/periodos/${periodoId}/publicar`,
  fallbackMsg: "Boletas del periodo publicadas.",
  tags: periodoTags,
});

export const despublicarBoletasPeriodo = makePublishMutation({
  url: (periodoId) => `/documentos/boletas/periodos/${periodoId}/despublicar`,
  fallbackMsg: "Boletas del periodo despublicadas.",
  tags: periodoTags,
});

export const publicarBoleta = makePublishMutation({
  url: ({ boletaId }) => `/documentos/boletas/${boletaId}/publicar`,
  fallbackMsg: "Boleta publicada.",
  tags: individualTags,
});

export const despublicarBoleta = makePublishMutation({
  url: ({ boletaId }) => `/documentos/boletas/${boletaId}/despublicar`,
  fallbackMsg: "Boleta despublicada.",
  tags: individualTags,
});
