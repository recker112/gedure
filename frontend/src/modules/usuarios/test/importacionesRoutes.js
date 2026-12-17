function notFound() {
  return { status: 404, body: { status: 404, msg: "La importación no existe" } };
}

export function createImportacionesRoutes({ importaciones, filasPorImportacion }) {
  let nextImpId = 50;

  return {
    "GET /importaciones": ({ search }) => {
      const page = Number.parseInt(search.get("page") ?? "1", 10) || 1;
      const perPage = Number.parseInt(search.get("per_page") ?? "15", 10) || 15;
      const ordered = [...importaciones].sort((a, b) => b.id - a.id);
      const start = (page - 1) * perPage;
      const slice = ordered.slice(start, start + perPage);
      const lastPage = Math.max(1, Math.ceil(ordered.length / perPage));

      return {
        body: {
          status: 200,
          data: slice,
          meta: {
            current_page: page,
            last_page: lastPage,
            per_page: perPage,
            total: ordered.length,
            from: slice.length ? start + 1 : null,
            to: slice.length ? start + slice.length : null,
          },
        },
      };
    },
    "GET /importaciones/plantilla": ({ search }) => {
      const tipo = search.get("tipo") ?? "representantes_estudiantes";
      const formato = search.get("formato") ?? "xlsx";
      return {
        status: 200,
        body: `plantilla:${tipo}:${formato}`,
      };
    },
    "POST /importaciones": ({ body }) => {
      const tipo = body instanceof FormData ? body.get("tipo") : body?.tipo;
      const archivo = body instanceof FormData ? body.get("archivo") : body?.archivo;
      const nombreOriginal =
        typeof archivo === "object" && archivo && "name" in archivo
          ? archivo.name
          : "importacion.xlsx";

      const created = {
        id: nextImpId++,
        tipo: tipo || "representantes_estudiantes",
        estado: "validando",
        nombre_original: nombreOriginal,
        user: { id: 1, name: "Owner Principal" },
        opciones: null,
        resumen: null,
        error: null,
        validada_at: null,
        aplicada_at: null,
        created_at: "2026-12-17T12:00:00.000Z",
        updated_at: "2026-12-17T12:00:00.000Z",
      };
      importaciones.unshift(created);
      filasPorImportacion[created.id] = [];

      return {
        status: 202,
        body: {
          status: 202,
          msg: "Archivo recibido. Validando las filas",
          data: { ...created },
        },
      };
    },
    "GET /importaciones/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) return notFound();
      return { body: { status: 200, data: { ...found } } };
    },
    "GET /importaciones/{id}/filas": ({ path, search }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) return notFound();
      const estado = search.get("estado") ?? "";
      const page = Number.parseInt(search.get("page") ?? "1", 10) || 1;
      const perPage = Number.parseInt(search.get("per_page") ?? "25", 10) || 25;

      const allRows = filasPorImportacion[id] ?? [];
      const filtered = estado ? allRows.filter((row) => row.estado === estado) : allRows;
      const start = (page - 1) * perPage;
      const slice = filtered.slice(start, start + perPage);
      const lastPage = Math.max(1, Math.ceil(filtered.length / perPage));

      return {
        body: {
          status: 200,
          data: slice,
          meta: {
            current_page: page,
            last_page: lastPage,
            per_page: perPage,
            total: filtered.length,
            from: slice.length ? start + 1 : null,
            to: slice.length ? start + slice.length : null,
          },
        },
      };
    },
    "POST /importaciones/{id}/confirmar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) return notFound();
      found.estado = "aplicando";
      found.opciones = {
        actualizar_existentes: Boolean(body?.actualizar_existentes),
        enviar_activacion: Boolean(body?.enviar_activacion),
      };
      return {
        status: 202,
        body: {
          status: 202,
          msg: "Importación confirmada. Aplicando los cambios",
          data: { ...found },
        },
      };
    },
    "GET /importaciones/{id}/errores": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) return notFound();
      return {
        status: 200,
        body: "fila;errores\n3;correo invalido\n",
      };
    },
    "DELETE /importaciones/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) return notFound();
      found.estado = "descartada";
      return {
        body: {
          status: 200,
          msg: "Importación descartada",
          data: { ...found },
        },
      };
    },
  };
}
