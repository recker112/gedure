/** `GET /notas/panel` — resumen de periodos, lapsos y secciones/materias accesibles. */
export const getPanelNotas = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      if (params?.periodo_escolar_id) search.set("periodo_escolar_id", String(params.periodo_escolar_id));
      if (params?.lapso_id) search.set("lapso_id", String(params.lapso_id));
      const qs = search.toString();
      return qs ? `/notas/panel?${qs}` : "/notas/panel";
    },
    transformResponse: (res) => res?.data ?? null,
    providesTags: [{ type: "Nota", id: "PANEL" }],
  });
