/** `GET /documentos/plantel` — configuración institucional del plantel. */
export const getPlantel = (builder) =>
  builder.query({
    query: () => "/documentos/plantel",
    transformResponse: (res) => res?.data ?? null,
    providesTags: [{ type: "Plantel", id: "CONFIG" }],
  });
