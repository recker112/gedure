import {
  ACTIVIDADES_PAGE_1,
  ACTIVIDADES_PAGE_2,
  PERMISOS_CATALOG,
  ROLES_CATALOG,
} from "./fixtures";

function applyEstado(items, estado) {
  if (estado === "todos") return items;
  if (estado === "bajas") return items.filter((u) => u.estado === "baja");
  if (estado === "activos") return items.filter((u) => u.estado === "activo");
  if (estado === "pendientes") return items.filter((u) => u.estado === "pendiente");
  if (estado === "suspendidos") return items.filter((u) => u.estado === "suspendido");
  return items.filter((u) => u.estado !== "baja");
}

function notFound() {
  return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
}

export function createPersonasRoutes({ users, estudiantes }) {
  let nextId = 100;

  return {
    "GET /roles": { body: { status: 200, data: ROLES_CATALOG } },
    "GET /permisos": { body: { status: 200, data: PERMISOS_CATALOG } },
    "GET /usuarios": ({ search }) => {
      const q = (search.get("q") ?? "").trim().toLowerCase();
      const rol = search.get("rol") ?? "";
      const estado = search.get("estado") ?? "actuales";
      const page = Number.parseInt(search.get("page") ?? "1", 10) || 1;
      const perPage = Number.parseInt(search.get("per_page") ?? "25", 10) || 25;

      let filtered = applyEstado(users, estado);
      if (q) {
        filtered = filtered.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q),
        );
      }
      if (rol === "none") {
        filtered = filtered.filter((u) => u.roles.length === 0);
      } else if (rol) {
        filtered = filtered.filter((u) => u.roles.includes(rol));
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
    "GET /usuarios/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      return { body: { status: 200, data: found } };
    },
    "POST /usuarios": ({ body }) => {
      const created = {
        id: nextId++,
        name: body?.name ?? "",
        username: body?.username ?? "",
        email: body?.email ?? "",
        telefono: body?.telefono ?? null,
        direccion: body?.direccion ?? null,
        sexo: body?.sexo ?? null,
        estado: "pendiente",
        roles: [...(body?.roles ?? [])],
        direct_permissions: [...(body?.permissions ?? [])],
        last_login_at: null,
        activated_at: null,
        created_at: "2026-12-17T10:00:00.000Z",
        suspended_at: null,
        suspended_reason: null,
        suspended_by: null,
        deleted_at: null,
        deleted_by: null,
      };
      users.push(created);
      return {
        status: 201,
        body: {
          status: 201,
          msg: body?.enviar_activacion
            ? "Usuario creado. Le enviamos el enlace de activación a su correo"
            : "Usuario creado",
          data: created,
        },
      };
    },
    "GET /usuarios/{id}/actividad": ({ search }) => {
      const tipo = search.get("tipo") ?? "";
      const cursor = search.get("cursor");

      if (tipo) {
        const all = [...ACTIVIDADES_PAGE_1, ...ACTIVIDADES_PAGE_2].filter((a) => a.tipo === tipo);
        return { body: { status: 200, data: all, next_cursor: null } };
      }

      if (cursor === "cursor-p2") {
        return { body: { status: 200, data: ACTIVIDADES_PAGE_2, next_cursor: null } };
      }
      return { body: { status: 200, data: ACTIVIDADES_PAGE_1, next_cursor: "cursor-p2" } };
    },
    "PATCH /usuarios/{id}": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      Object.assign(found, body);
      return { body: { status: 200, msg: "Datos actualizados", data: { ...found } } };
    },
    "PUT /usuarios/{id}/roles": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.roles = [...(body?.roles ?? [])];
      return { body: { status: 200, msg: "Roles actualizados", data: { ...found } } };
    },
    "PUT /usuarios/{id}/permisos": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.direct_permissions = [...(body?.permissions ?? [])];
      return { body: { status: 200, msg: "Permisos actualizados", data: { ...found } } };
    },
    "POST /usuarios/roles/bloque": ({ body }) => {
      const ids = body?.user_ids ?? [];
      const updated = users.filter((u) => ids.includes(u.id));
      return {
        body: {
          status: 200,
          msg: `Roles actualizados a ${updated.length} personas`,
          data: { updated, failed: [] },
        },
      };
    },
    "POST /usuarios/{id}/activacion": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      return { body: { status: 200, msg: "Enlace de activación enviado" } };
    },
    "POST /usuarios/{id}/suspender": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.estado = "suspendido";
      found.suspended_at = "2026-12-17T12:00:00.000Z";
      found.suspended_reason = body?.motivo ?? null;
      found.suspended_by = { id: 1, name: "Owner Principal" };
      return { body: { status: 200, msg: "Cuenta suspendida", data: { ...found } } };
    },
    "POST /usuarios/{id}/reactivar": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.estado = found.activated_at ? "activo" : "pendiente";
      found.suspended_at = null;
      found.suspended_reason = null;
      found.suspended_by = null;
      return { body: { status: 200, msg: "Cuenta reactivada", data: { ...found } } };
    },
    "DELETE /usuarios/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.estado = "baja";
      found.deleted_at = "2026-12-17T12:05:00.000Z";
      found.deleted_by = { id: 1, name: "Owner Principal" };
      return { body: { status: 200, msg: "Cuenta dada de baja", data: { ...found } } };
    },
    "POST /usuarios/{id}/restaurar": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      found.estado = found.activated_at ? "activo" : "pendiente";
      found.deleted_at = null;
      found.deleted_by = null;
      found.suspended_at = null;
      found.suspended_reason = null;
      found.suspended_by = null;
      return { body: { status: 200, msg: "Cuenta restaurada", data: { ...found } } };
    },
    "DELETE /usuarios/{id}/sesiones": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return notFound();
      return { body: { status: 200, msg: "Se cerraron 2 sesiones" } };
    },
    "GET /usuarios/{id}/estudiantes": ({ path }) => {
      const userId = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === userId);
      if (!found) return notFound();
      const vinculos = estudiantes
        .filter((e) => e.representantes.some((r) => r.id === userId))
        .map((e) => {
          const rep = e.representantes.find((r) => r.id === userId);
          return { estudiante: { ...e }, parentesco: rep.parentesco, principal: rep.principal };
        });
      return { body: { status: 200, data: vinculos } };
    },
  };
}
