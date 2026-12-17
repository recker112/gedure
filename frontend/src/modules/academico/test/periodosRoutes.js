export function createPeriodosRoutes({ periodos }) {
  let nextPeriodoId = 100;
  let nextLapsoId = 1000;

  // path = "/academico/periodos/2" o "/academico/periodos/2/activar" -> índice 3
  const idFromPath = (path) => Number.parseInt(path.split("/")[3], 10);

  const findLapso = (lapsoId) => {
    for (const p of periodos) {
      const l = p.lapsos.find((item) => item.id === lapsoId);
      if (l) return { periodo: p, lapso: l };
    }
    return null;
  };

  return {
    "GET /academico/periodos": ({ search }) => {
      const estado = search.get("estado");
      const data = estado ? periodos.filter((p) => p.estado === estado) : periodos;
      return { body: { status: 200, data } };
    },

    "GET /academico/periodos/{id}": ({ path }) => {
      const p = periodos.find((item) => item.id === idFromPath(path));
      if (!p) return { status: 404, body: { status: 404, msg: "El periodo escolar no existe" } };
      return { body: { status: 200, data: p } };
    },

    "POST /academico/periodos": ({ body }) => {
      const id = nextPeriodoId++;
      const nuevo = {
        id,
        nombre: body.nombre,
        fecha_inicio: body.fecha_inicio,
        fecha_fin: body.fecha_fin,
        estado: "borrador",
        abierto_at: null,
        cerrado_at: null,
        cerrado_por: null,
        secciones_count: 0,
        inscripciones_count: 0,
        lapsos: [1, 2, 3].map((numero) => ({
          id: nextLapsoId++,
          periodo_escolar_id: id,
          numero,
          nombre: numero === 1 ? "1.er Lapso" : numero === 2 ? "2.º Lapso" : "3.er Lapso",
          fecha_inicio: body.fecha_inicio,
          fecha_fin: body.fecha_fin,
          estado: "pendiente",
          carga_abierta: false,
          activado_at: null,
          cerrado_at: null,
          cerrado_por: null,
        })),
      };
      periodos.unshift(nuevo);
      return { status: 201, body: { status: 201, msg: "Periodo escolar creado con sus 3 lapsos", data: nuevo } };
    },

    "PATCH /academico/periodos/{id}": ({ path, body }) => {
      const p = periodos.find((item) => item.id === idFromPath(path));
      if (!p) return { status: 404, body: { status: 404, msg: "El periodo escolar no existe" } };
      Object.assign(p, body);
      return { body: { status: 200, msg: "Periodo escolar actualizado", data: p } };
    },

    "DELETE /academico/periodos/{id}": ({ path }) => {
      const idx = periodos.findIndex((item) => item.id === idFromPath(path));
      if (idx === -1) return { status: 404, body: { status: 404, msg: "El periodo escolar no existe" } };
      periodos.splice(idx, 1);
      return { body: { status: 200, msg: "Periodo escolar eliminado" } };
    },

    "POST /academico/periodos/{id}/activar": ({ path }) => {
      const p = periodos.find((item) => item.id === idFromPath(path));
      if (!p) return { status: 404, body: { status: 404, msg: "El periodo escolar no existe" } };
      p.estado = "activo";
      p.abierto_at = "2026-09-15T12:00:00Z";
      return { body: { status: 200, msg: "Periodo escolar activado", data: p } };
    },

    "POST /academico/periodos/{id}/cerrar": ({ path }) => {
      const p = periodos.find((item) => item.id === idFromPath(path));
      if (!p) return { status: 404, body: { status: 404, msg: "El periodo escolar no existe" } };
      p.estado = "cerrado";
      p.cerrado_at = "2027-07-15T12:00:00Z";
      return { body: { status: 200, msg: "Periodo escolar cerrado", data: p } };
    },

    "PATCH /academico/lapsos/{id}": ({ path, body }) => {
      const found = findLapso(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El lapso no existe" } };
      Object.assign(found.lapso, body);
      return { body: { status: 200, msg: "Lapso actualizado", data: found.lapso } };
    },

    "POST /academico/lapsos/{id}/activar": ({ path }) => {
      const found = findLapso(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El lapso no existe" } };
      found.lapso.estado = "activo";
      found.lapso.carga_abierta = false;
      return { body: { status: 200, msg: "Lapso activado", data: found.lapso } };
    },

    "POST /academico/lapsos/{id}/abrir-carga": ({ path }) => {
      const found = findLapso(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El lapso no existe" } };
      found.lapso.carga_abierta = true;
      return { body: { status: 200, msg: "Carga de notas abierta", data: found.lapso } };
    },

    "POST /academico/lapsos/{id}/cerrar-carga": ({ path }) => {
      const found = findLapso(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El lapso no existe" } };
      found.lapso.carga_abierta = false;
      return { body: { status: 200, msg: "Carga de notas cerrada", data: found.lapso } };
    },

    "POST /academico/lapsos/{id}/cerrar": ({ path }) => {
      const found = findLapso(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El lapso no existe" } };
      found.lapso.estado = "cerrado";
      found.lapso.carga_abierta = false;
      return { body: { status: 200, msg: "Lapso cerrado", data: found.lapso } };
    },
  };
}
