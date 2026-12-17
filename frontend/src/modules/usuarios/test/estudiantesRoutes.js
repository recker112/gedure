export function createEstudiantesRoutes({ users, estudiantes }) {
  let nextEstId = 200;

  return {
    "GET /estudiantes": ({ search }) => {
      const q = (search.get("q") ?? "").trim().toLowerCase();
      const estado = search.get("estado") ?? "activo";
      const sinRep = search.get("sin_representante") === "1";
      const page = Number.parseInt(search.get("page") ?? "1", 10) || 1;
      const perPage = Number.parseInt(search.get("per_page") ?? "25", 10) || 25;

      let filtered =
        estado === "todos" ? estudiantes : estudiantes.filter((e) => e.estado === estado);
      if (q) {
        filtered = filtered.filter(
          (e) =>
            e.nombres.toLowerCase().includes(q) ||
            e.apellidos.toLowerCase().includes(q) ||
            e.cedula.toLowerCase().includes(q),
        );
      }
      if (sinRep) {
        filtered = filtered.filter((e) => e.representantes.length === 0);
      }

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
    "GET /estudiantes/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = estudiantes.find((e) => e.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "El estudiante no existe" } };
      return { body: { status: 200, data: found } };
    },
    "POST /estudiantes": ({ body }) => {
      const created = {
        id: nextEstId++,
        nacionalidad: "V",
        estado: "activo",
        edad: 11,
        representantes: [],
        ...body,
      };
      estudiantes.push(created);
      return { status: 201, body: { status: 201, msg: "Estudiante registrado", data: created } };
    },
    "PATCH /estudiantes/{id}": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = estudiantes.find((e) => e.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "El estudiante no existe" } };
      Object.assign(found, body);
      return { body: { status: 200, msg: "Datos del estudiante actualizados", data: { ...found } } };
    },
    "DELETE /estudiantes/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const idx = estudiantes.findIndex((e) => e.id === id);
      if (idx === -1) return { status: 404, body: { status: 404, msg: "El estudiante no existe" } };
      estudiantes.splice(idx, 1);
      return { body: { status: 200, msg: "Estudiante eliminado" } };
    },
    "POST /estudiantes/{id}/representantes": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const est = estudiantes.find((e) => e.id === id);
      const repUser = users.find((u) => u.id === body?.user_id);
      if (!est || !repUser) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      if (body?.principal) {
        est.representantes.forEach((r) => {
          r.principal = false;
        });
      }
      est.representantes.push({
        id: repUser.id,
        name: repUser.name,
        username: repUser.username,
        email: repUser.email,
        telefono: repUser.telefono,
        estado: repUser.estado,
        parentesco: body.parentesco,
        principal: Boolean(body.principal),
      });
      return { body: { status: 200, msg: "Representante vinculado", data: { ...est } } };
    },
    "PATCH /estudiantes/{id}/representantes/{userId}": ({ path, body }) => {
      const parts = path.split("/");
      const est = estudiantes.find((e) => e.id === Number.parseInt(parts[2], 10));
      const userId = Number.parseInt(parts[4], 10);
      const rep = est?.representantes.find((r) => r.id === userId);
      if (!est || !rep) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      if (body?.principal) {
        est.representantes.forEach((r) => {
          r.principal = false;
        });
      }
      Object.assign(rep, body);
      return { body: { status: 200, msg: "Vínculo actualizado", data: { ...est } } };
    },
    "DELETE /estudiantes/{id}/representantes/{userId}": ({ path }) => {
      const parts = path.split("/");
      const est = estudiantes.find((e) => e.id === Number.parseInt(parts[2], 10));
      const userId = Number.parseInt(parts[4], 10);
      if (!est) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      est.representantes = est.representantes.filter((r) => r.id !== userId);
      return { body: { status: 200, msg: "Representante desvinculado", data: { ...est } } };
    },
  };
}
