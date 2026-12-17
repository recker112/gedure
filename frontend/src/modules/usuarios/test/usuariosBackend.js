import { serveAuth } from "../../../test/authBackend";

export const ROLES_CATALOG = [
  {
    name: "owner",
    label: "Owner",
    description: "Control total de la plataforma.",
    permissions: [],
  },
  {
    name: "admin",
    label: "Administración",
    description: "Gestiona usuarios, cursos y operaciones del plantel.",
    permissions: ["usuarios.usuario.show", "usuarios.usuario.create", "usuarios.usuario.update"],
  },
  {
    name: "profesor",
    label: "Profesor",
    description: "Carga notas y consulta sus secciones.",
    permissions: [],
  },
  {
    name: "representante",
    label: "Representante",
    description: "Consulta información de sus estudiantes.",
    permissions: ["mis-estudiantes.estudiante.show"],
  },
];

export const PERMISOS_CATALOG = [
  {
    modulo: "usuarios",
    permissions: [
      "usuarios.usuario.show",
      "usuarios.usuario.create",
      "usuarios.usuario.update",
      "usuarios.usuario.destroy",
      "usuarios.rol.update",
    ],
  },
  {
    modulo: "mis-estudiantes",
    permissions: ["mis-estudiantes.estudiante.show"],
  },
];

export const USUARIOS_FIXTURE = [
  {
    id: 1,
    name: "Owner Principal",
    username: "10000001",
    email: "owner@example.com",
    telefono: "0412-1112233",
    direccion: "Av. Bolívar, Turmero",
    sexo: "M",
    estado: "activo",
    roles: ["owner"],
    direct_permissions: [],
    last_login_at: "2026-12-15T14:30:00.000Z",
    activated_at: "2026-09-01T10:00:00.000Z",
    created_at: "2026-09-01T10:00:00.000Z",
    suspended_at: null,
    suspended_reason: null,
    suspended_by: null,
    deleted_at: null,
    deleted_by: null,
  },
  {
    id: 2,
    name: "María Gómez",
    username: "18234567",
    email: "maria@example.com",
    telefono: "0414-5556677",
    direccion: "Urb. La Montaña",
    sexo: "F",
    estado: "activo",
    roles: ["admin", "representante"],
    direct_permissions: ["usuarios.rol.update", "usuarios.usuario.show"],
    last_login_at: "2026-12-16T08:15:00.000Z",
    activated_at: "2026-10-05T12:00:00.000Z",
    created_at: "2026-10-01T09:00:00.000Z",
    suspended_at: null,
    suspended_reason: null,
    suspended_by: null,
    deleted_at: null,
    deleted_by: null,
  },
  {
    id: 3,
    name: "Carlos Pérez",
    username: "22334455",
    email: "carlos@example.com",
    telefono: null,
    direccion: null,
    sexo: "M",
    estado: "pendiente",
    roles: ["profesor"],
    direct_permissions: [],
    last_login_at: null,
    activated_at: null,
    created_at: "2026-12-10T11:00:00.000Z",
    suspended_at: null,
    suspended_reason: null,
    suspended_by: null,
    deleted_at: null,
    deleted_by: null,
  },
  {
    id: 4,
    name: "Lucía Rojas",
    username: "19876543",
    email: "lucia@example.com",
    telefono: "0424-9998877",
    direccion: null,
    sexo: "F",
    estado: "suspendido",
    roles: ["representante"],
    direct_permissions: [],
    last_login_at: "2026-11-20T16:00:00.000Z",
    activated_at: "2026-09-12T10:00:00.000Z",
    created_at: "2026-09-10T10:00:00.000Z",
    suspended_at: "2026-12-01T15:00:00.000Z",
    suspended_reason: "Revisión administrativa",
    suspended_by: { id: 1, name: "Owner Principal" },
    deleted_at: null,
    deleted_by: null,
  },
  {
    id: 5,
    name: "Pedro Salas",
    username: "15678901",
    email: "pedro@example.com",
    telefono: null,
    direccion: null,
    sexo: "M",
    estado: "baja",
    roles: [],
    direct_permissions: [],
    last_login_at: null,
    activated_at: "2026-09-05T10:00:00.000Z",
    created_at: "2026-09-05T10:00:00.000Z",
    suspended_at: null,
    suspended_reason: null,
    suspended_by: null,
    deleted_at: "2026-12-02T18:00:00.000Z",
    deleted_by: { id: 1, name: "Owner Principal" },
  },
];

export const ESTUDIANTES_FIXTURE = [
  {
    id: 10,
    cedula: "31234567",
    nacionalidad: "V",
    nombres: "Sofía",
    apellidos: "Ramírez",
    fecha_nacimiento: "2014-05-10",
    edad: 12,
    sexo: "F",
    estado_nacimiento: "Aragua",
    lugar_nacimiento: "Turmero",
    lateralidad: "derecho",
    direccion: "Urb. La Montaña, Calle 3, Casa 12",
    sector: "urbanizacion",
    tipo_vivienda: "casa",
    zona: "urbana",
    condicion_vivienda: "propia_pagada",
    becado: false,
    alojado: false,
    estado: "activo",
    observaciones: null,
    representantes: [
      {
        id: 2,
        name: "María Gómez",
        username: "18234567",
        email: "maria@example.com",
        telefono: "0414-5556677",
        estado: "activo",
        parentesco: "madre",
        principal: true,
      },
    ],
  },
  {
    id: 11,
    cedula: "32999888",
    nacionalidad: "V",
    nombres: "Mateo",
    apellidos: "Castro",
    fecha_nacimiento: "2013-09-20",
    edad: 13,
    sexo: "M",
    estado_nacimiento: "Aragua",
    lugar_nacimiento: "Maracay",
    lateralidad: null,
    direccion: null,
    sector: null,
    tipo_vivienda: null,
    zona: null,
    condicion_vivienda: null,
    becado: null,
    alojado: null,
    estado: "activo",
    observaciones: null,
    representantes: [],
  },
  {
    id: 12,
    cedula: "30555111",
    nacionalidad: "V",
    nombres: "Diego",
    apellidos: "Méndez",
    fecha_nacimiento: "2011-01-12",
    edad: 15,
    sexo: "M",
    estado_nacimiento: "Aragua",
    lugar_nacimiento: "Turmero",
    lateralidad: null,
    direccion: null,
    sector: null,
    tipo_vivienda: null,
    zona: null,
    condicion_vivienda: null,
    becado: null,
    alojado: null,
    estado: "retirado",
    observaciones: null,
    representantes: [],
  },
];

export const ACTIVIDADES_PAGE_1 = [
  {
    id: 102,
    tipo: "login",
    titulo: "Inició sesión",
    actor: null,
    meta: null,
    created_at: "2026-12-16T08:15:00.000Z",
  },
  {
    id: 101,
    tipo: "rol_cambiado",
    titulo: "Se agregó el rol Administración",
    actor: { id: 1, name: "Owner Principal" },
    meta: { rol: "admin", cambio: "agregado" },
    created_at: "2026-10-02T11:30:00.000Z",
  },
];

export const ACTIVIDADES_PAGE_2 = [
  {
    id: 100,
    tipo: "cuenta_creada",
    titulo: "Cuenta creada",
    actor: { id: 1, name: "Owner Principal" },
    meta: null,
    created_at: "2026-10-01T09:00:00.000Z",
  },
];

export const IMPORTACIONES_FIXTURE = [
  {
    id: 1,
    tipo: "representantes_estudiantes",
    estado: "completada",
    nombre_original: "matricula_inicial.xlsx",
    user: { id: 1, name: "Owner Principal" },
    opciones: { actualizar_existentes: false, enviar_activacion: false },
    resumen: {
      filas: 2,
      validas: 2,
      con_error: 0,
      usuarios_nuevos: 1,
      usuarios_existentes: 1,
      estudiantes_nuevos: 2,
      estudiantes_existentes: 0,
      vinculos_nuevos: 2,
      aplicadas: 2,
      fallidas: 0,
      usuarios_creados: 1,
      usuarios_actualizados: 0,
      estudiantes_creados: 2,
      estudiantes_actualizados: 0,
      vinculos_creados: 2,
      avisos: [],
    },
    error: null,
    validada_at: "2026-12-16T09:05:00.000Z",
    aplicada_at: "2026-12-16T09:10:00.000Z",
    created_at: "2026-12-16T09:00:00.000Z",
    updated_at: "2026-12-16T09:10:00.000Z",
  },
];

export const IMPORTACION_FILAS_FIXTURE = {
  1: [
    {
      id: 1001,
      numero: 2,
      datos: {
        estudiante_cedula: "31234567",
        estudiante_nombres: "Sofía",
        estudiante_apellidos: "Ramírez",
        representante_cedula: "18234567",
        representante_nombre: "María Gómez",
        representante_correo: "maria@example.com",
      },
      estado: "aplicada",
      errores: null,
      resultado: { usuario: "existente", estudiante: "creado", vinculo: "creado" },
    },
  ],
};

function applyEstado(items, estado) {
  if (estado === "todos") return items;
  if (estado === "bajas") return items.filter((u) => u.estado === "baja");
  if (estado === "activos") return items.filter((u) => u.estado === "activo");
  if (estado === "pendientes") return items.filter((u) => u.estado === "pendiente");
  if (estado === "suspendidos") return items.filter((u) => u.estado === "suspendido");
  return items.filter((u) => u.estado !== "baja");
}

/**
 * Simula los endpoints del módulo Usuarios + Auth. Usa una copia por llamada
 * para que altas y cambios de estado reflejen su efecto al invalidar caché sin
 * filtrar estado entre tests.
 */
export function serveUsuarios(overrides = {}) {
  const users = USUARIOS_FIXTURE.map((u) => ({
    ...u,
    roles: [...u.roles],
    direct_permissions: [...u.direct_permissions],
  }));
  const estudiantes = ESTUDIANTES_FIXTURE.map((e) => ({
    ...e,
    representantes: e.representantes.map((r) => ({ ...r })),
  }));
  const importaciones = IMPORTACIONES_FIXTURE.map((imp) => ({
    ...imp,
    user: imp.user ? { ...imp.user } : null,
    opciones: imp.opciones ? { ...imp.opciones } : null,
    resumen: imp.resumen ? { ...imp.resumen, avisos: [...(imp.resumen.avisos ?? [])] } : null,
  }));
  const filasPorImportacion = Object.fromEntries(
    Object.entries(IMPORTACION_FILAS_FIXTURE).map(([impId, rows]) => [
      impId,
      rows.map((r) => ({ ...r, datos: { ...r.datos } })),
    ]),
  );
  let nextId = 100;
  let nextEstId = 200;
  let nextImpId = 50;

  return serveAuth({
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
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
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
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      Object.assign(found, body);
      return { body: { status: 200, msg: "Datos actualizados", data: { ...found } } };
    },
    "PUT /usuarios/{id}/roles": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      found.roles = [...(body?.roles ?? [])];
      return { body: { status: 200, msg: "Roles actualizados", data: { ...found } } };
    },
    "PUT /usuarios/{id}/permisos": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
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
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      return { body: { status: 200, msg: "Enlace de activación enviado" } };
    },
    "POST /usuarios/{id}/suspender": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      found.estado = "suspendido";
      found.suspended_at = "2026-12-17T12:00:00.000Z";
      found.suspended_reason = body?.motivo ?? null;
      found.suspended_by = { id: 1, name: "Owner Principal" };
      return { body: { status: 200, msg: "Cuenta suspendida", data: { ...found } } };
    },
    "POST /usuarios/{id}/reactivar": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      found.estado = found.activated_at ? "activo" : "pendiente";
      found.suspended_at = null;
      found.suspended_reason = null;
      found.suspended_by = null;
      return { body: { status: 200, msg: "Cuenta reactivada", data: { ...found } } };
    },
    "DELETE /usuarios/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      found.estado = "baja";
      found.deleted_at = "2026-12-17T12:05:00.000Z";
      found.deleted_by = { id: 1, name: "Owner Principal" };
      return { body: { status: 200, msg: "Cuenta dada de baja", data: { ...found } } };
    },
    "POST /usuarios/{id}/restaurar": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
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
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      return { body: { status: 200, msg: "Se cerraron 2 sesiones" } };
    },
    "GET /usuarios/{id}/estudiantes": ({ path }) => {
      const userId = Number.parseInt(path.split("/")[2], 10);
      const found = users.find((u) => u.id === userId);
      if (!found) return { status: 404, body: { status: 404, msg: "Persona no encontrada" } };
      const vinculos = estudiantes
        .filter((e) => e.representantes.some((r) => r.id === userId))
        .map((e) => {
          const rep = e.representantes.find((r) => r.id === userId);
          return { estudiante: { ...e }, parentesco: rep.parentesco, principal: rep.principal };
        });
      return { body: { status: 200, data: vinculos } };
    },
    "GET /estudiantes": ({ search }) => {
      const q = (search.get("q") ?? "").trim().toLowerCase();
      const estado = search.get("estado") ?? "activo";
      const sinRep = search.get("sin_representante") === "1";
      const page = Number.parseInt(search.get("page") ?? "1", 10) || 1;
      const perPage = Number.parseInt(search.get("per_page") ?? "25", 10) || 25;

      let filtered = estado === "todos" ? estudiantes : estudiantes.filter((e) => e.estado === estado);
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
      if (body?.principal) est.representantes.forEach((r) => { r.principal = false; });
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
      if (body?.principal) est.representantes.forEach((r) => { r.principal = false; });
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
      if (!found) {
        return { status: 404, body: { status: 404, msg: "La importación no existe" } };
      }
      return { body: { status: 200, data: { ...found } } };
    },
    "GET /importaciones/{id}/filas": ({ path, search }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) {
        return { status: 404, body: { status: 404, msg: "La importación no existe" } };
      }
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
      if (!found) {
        return { status: 404, body: { status: 404, msg: "La importación no existe" } };
      }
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
      if (!found) {
        return { status: 404, body: { status: 404, msg: "La importación no existe" } };
      }
      return {
        status: 200,
        body: "fila;errores\n3;correo invalido\n",
      };
    },
    "DELETE /importaciones/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = importaciones.find((imp) => imp.id === id);
      if (!found) {
        return { status: 404, body: { status: 404, msg: "La importación no existe" } };
      }
      found.estado = "descartada";
      return {
        body: {
          status: 200,
          msg: "Importación descartada",
          data: { ...found },
        },
      };
    },
    ...overrides,
  });
}
