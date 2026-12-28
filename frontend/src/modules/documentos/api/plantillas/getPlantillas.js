/** `GET /documentos/plantillas` — lista los 4 slots de plantillas `.docx`. */
export const getPlantillas = (builder) =>
  builder.query({
    query: () => "/documentos/plantillas",
    transformResponse: (res) => res?.data ?? [],
    providesTags: [{ type: "PlantillaDocumento", id: "LIST" }],
  });
