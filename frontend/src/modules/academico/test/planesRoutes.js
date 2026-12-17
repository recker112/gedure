export function createPlanesRoutes({ planes, materias }) {
  let nextPlanId = 100;
  let nextGradoId = 1000;
  let nextPensumId = 5000;
  let nextMateriaId = 500;

  const idFromPath = (path) => Number.parseInt(path.split("/")[3], 10);

  const findGrado = (gradoId) => {
    for (const plan of planes) {
      const grado = plan.grados.find((g) => g.id === gradoId);
      if (grado) return { plan, grado };
    }
    return null;
  };

  const recalcCounts = () => {
    for (const plan of planes) {
      let total = 0;
      for (const g of plan.grados) {
        g.pensum_count = g.pensum.length;
        total += g.pensum.length;
      }
      plan.pensum_count = total;
    }
    for (const m of materias) {
      let uses = 0;
      for (const plan of planes) {
        for (const g of plan.grados) {
          if (g.pensum.some((p) => p.materia_id === m.id)) uses++;
        }
      }
      m.pensum_count = uses;
    }
  };

  return {
    "GET /academico/planes-estudio": () => {
      recalcCounts();
      return { body: { status: 200, data: planes } };
    },

    "GET /academico/planes-estudio/{id}": ({ path }) => {
      recalcCounts();
      const plan = planes.find((p) => p.id === idFromPath(path));
      if (!plan) return { status: 404, body: { status: 404, msg: "El plan de estudio no existe" } };
      return { body: { status: 200, data: plan } };
    },

    "POST /academico/planes-estudio": ({ body }) => {
      const id = nextPlanId++;
      const escala = body.nivel === "primaria" ? "literal" : "numerica";
      const grados = body.crear_grados_plantilla
        ? [1, 2, 3, 4, 5, 6].map((orden) => ({
            id: nextGradoId++,
            plan_estudio_id: id,
            orden,
            nombre: body.nivel === "primaria" ? `${orden}.º Grado` : `${orden}.º Año`,
            nombre_corto: body.nivel === "primaria" ? `${orden}G` : `${orden}A`,
            es_egreso: body.nivel === "media_tecnica" && orden === 6,
            pensum_count: 0,
            pensum: [],
          }))
        : [];
      const nuevo = {
        id,
        nombre: body.nombre,
        codigo_ministerio: body.codigo_ministerio,
        nivel: body.nivel,
        escala,
        activo: true,
        pensum_count: 0,
        grados,
      };
      planes.push(nuevo);
      return { status: 201, body: { status: 201, msg: "Plan de estudio creado", data: nuevo } };
    },

    "PATCH /academico/planes-estudio/{id}": ({ path, body }) => {
      const plan = planes.find((p) => p.id === idFromPath(path));
      if (!plan) return { status: 404, body: { status: 404, msg: "El plan de estudio no existe" } };
      Object.assign(plan, body);
      return { body: { status: 200, msg: "Plan de estudio actualizado", data: plan } };
    },

    "DELETE /academico/planes-estudio/{id}": ({ path }) => {
      const idx = planes.findIndex((p) => p.id === idFromPath(path));
      if (idx === -1) return { status: 404, body: { status: 404, msg: "El plan de estudio no existe" } };
      planes.splice(idx, 1);
      return { body: { status: 200, msg: "Plan de estudio eliminado" } };
    },

    "POST /academico/planes-estudio/{id}/grados/plantilla": ({ path }) => {
      const plan = planes.find((p) => p.id === idFromPath(path));
      if (!plan) return { status: 404, body: { status: 404, msg: "El plan de estudio no existe" } };
      const creados = [1, 2, 3, 4, 5, 6].map((orden) => ({
        id: nextGradoId++,
        plan_estudio_id: plan.id,
        orden,
        nombre: plan.nivel === "primaria" ? `${orden}.º Grado` : `${orden}.º Año`,
        nombre_corto: plan.nivel === "primaria" ? `${orden}G` : `${orden}A`,
        es_egreso: plan.nivel === "media_tecnica" && orden === 6,
        pensum_count: 0,
        pensum: [],
      }));
      plan.grados.push(...creados);
      return { status: 201, body: { status: 201, msg: "Se generaron los 6 grados del plan de estudio", data: creados } };
    },

    "POST /academico/planes-estudio/{id}/grados": ({ path, body }) => {
      const plan = planes.find((p) => p.id === idFromPath(path));
      if (!plan) return { status: 404, body: { status: 404, msg: "El plan de estudio no existe" } };
      const nuevo = {
        id: nextGradoId++,
        plan_estudio_id: plan.id,
        orden: body.orden,
        nombre: body.nombre,
        nombre_corto: body.nombre_corto,
        es_egreso: Boolean(body.es_egreso),
        pensum_count: 0,
        pensum: [],
      };
      plan.grados.push(nuevo);
      plan.grados.sort((a, b) => a.orden - b.orden);
      return { status: 201, body: { status: 201, msg: "Grado creado", data: nuevo } };
    },

    "PATCH /academico/grados/{id}": ({ path, body }) => {
      const found = findGrado(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El grado no existe" } };
      Object.assign(found.grado, body);
      found.plan.grados.sort((a, b) => a.orden - b.orden);
      return { body: { status: 200, msg: "Grado actualizado", data: found.grado } };
    },

    "DELETE /academico/grados/{id}": ({ path }) => {
      const found = findGrado(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El grado no existe" } };
      found.plan.grados = found.plan.grados.filter((g) => g.id !== found.grado.id);
      return { body: { status: 200, msg: "Grado eliminado" } };
    },

    "PUT /academico/grados/{id}/pensum": ({ path, body }) => {
      const found = findGrado(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "El grado no existe" } };
      found.grado.pensum = (body.materias ?? []).map((item) => {
        const mat = materias.find((m) => m.id === item.materia_id);
        return {
          id: nextPensumId++,
          grado_id: found.grado.id,
          materia_id: item.materia_id,
          orden: item.orden,
          horas_semanales: item.horas_semanales ?? null,
          obligatoria: item.obligatoria ?? true,
          materia: mat ?? null,
        };
      });
      recalcCounts();
      return { body: { status: 200, msg: "Pensum actualizado", data: found.grado.pensum } };
    },

    "GET /academico/materias": ({ search }) => {
      recalcCounts();
      const q = (search.get("q") ?? "").trim().toLowerCase();
      const activa = search.get("activa");
      let data = materias;
      if (q) {
        data = data.filter(
          (m) =>
            m.codigo.toLowerCase().includes(q) ||
            m.nombre.toLowerCase().includes(q) ||
            (m.area ?? "").toLowerCase().includes(q),
        );
      }
      if (activa === "true" || activa === "1") data = data.filter((m) => m.activa);
      if (activa === "false" || activa === "0") data = data.filter((m) => !m.activa);
      return { body: { status: 200, data } };
    },

    "POST /academico/materias": ({ body }) => {
      const nueva = {
        id: nextMateriaId++,
        codigo: String(body.codigo).toUpperCase(),
        nombre: body.nombre,
        nombre_corto: body.nombre_corto,
        area: body.area ?? null,
        es_pasantia: Boolean(body.es_pasantia),
        activa: true,
        pensum_count: 0,
      };
      materias.push(nueva);
      return { status: 201, body: { status: 201, msg: "Materia creada", data: nueva } };
    },

    "PATCH /academico/materias/{id}": ({ path, body }) => {
      const m = materias.find((item) => item.id === idFromPath(path));
      if (!m) return { status: 404, body: { status: 404, msg: "La materia no existe" } };
      Object.assign(m, body);
      return { body: { status: 200, msg: "Materia actualizada", data: m } };
    },

    "DELETE /academico/materias/{id}": ({ path }) => {
      const idx = materias.findIndex((item) => item.id === idFromPath(path));
      if (idx === -1) return { status: 404, body: { status: 404, msg: "La materia no existe" } };
      materias.splice(idx, 1);
      return { body: { status: 200, msg: "Materia eliminada" } };
    },
  };
}
