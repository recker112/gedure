export function createSeccionesRoutes({ periodos, planes, materias, secciones, profesores, estudiantes }) {
  let nextSeccionId = 450;
  let nextAsignacionId = 650;
  let nextInscripcionId = 950;
  let nextPendienteId = 1200;

  const idFromPath = (path) => Number.parseInt(path.split("/")[3], 10);

  const findInscripcion = (inscripcionId) => {
    for (const sec of secciones) {
      const insc = sec.inscripciones.find((i) => i.id === inscripcionId);
      if (insc) return { seccion: sec, inscripcion: insc };
    }
    return null;
  };

  const findPendiente = (pendienteId) => {
    for (const sec of secciones) {
      for (const insc of sec.inscripciones) {
        const mp = insc.materias_pendientes.find((p) => p.id === pendienteId);
        if (mp) return { seccion: sec, inscripcion: insc, pendiente: mp };
      }
    }
    return null;
  };

  const recalcSeccion = (sec) => {
    sec.inscripciones_count = sec.inscripciones.filter((i) => i.estado === "activa").length;
    sec.asignaciones_count = sec.asignaciones.length;
    sec.pensum_count = sec.pensum.length;
  };

  return {
    "GET /usuarios": ({ search }) => {
      const estado = search.get("estado");
      const validEstados = ["actuales", "activos", "pendientes", "suspendidos", "bajas", "todos"];
      if (estado && !validEstados.includes(estado)) {
        return { status: 422, body: { status: 422, msg: "El campo estado no es válido." } };
      }
      return {
        body: {
          status: 200,
          data: profesores,
          meta: { current_page: 1, last_page: 1, per_page: 100, total: profesores.length, from: 1, to: profesores.length },
        },
      };
    },

    "GET /estudiantes": ({ search }) => {
      const q = (search.get("q") ?? "").trim().toLowerCase();
      let list = estudiantes;
      if (q) {
        list = list.filter(
          (e) =>
            e.nombres.toLowerCase().includes(q) ||
            e.apellidos.toLowerCase().includes(q) ||
            e.cedula.includes(q),
        );
      }
      return {
        body: {
          status: 200,
          data: list,
          meta: { current_page: 1, last_page: 1, per_page: 50, total: list.length, from: 1, to: list.length },
        },
      };
    },

    "GET /academico/secciones": ({ search }) => {
      const periodoId = Number.parseInt(search.get("periodo_escolar_id") ?? "", 10) || null;
      const planId = Number.parseInt(search.get("plan_estudio_id") ?? "", 10) || null;
      const gradoId = Number.parseInt(search.get("grado_id") ?? "", 10) || null;
      const q = (search.get("q") ?? "").trim().toLowerCase();

      let list = secciones.map((s) => {
        recalcSeccion(s);
        return s;
      });
      if (periodoId) list = list.filter((s) => s.periodo_escolar_id === periodoId);
      if (planId) list = list.filter((s) => s.plan?.id === planId);
      if (gradoId) list = list.filter((s) => s.grado_id === gradoId);
      if (q) {
        list = list.filter(
          (s) =>
            s.letra.toLowerCase().includes(q) ||
            (s.codigo ?? "").toLowerCase().includes(q) ||
            (s.grado?.nombre ?? "").toLowerCase().includes(q),
        );
      }
      return { body: { status: 200, data: list } };
    },

    "GET /academico/secciones/{id}": ({ path }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      recalcSeccion(sec);
      return {
        body: {
          status: 200,
          data: {
            ...sec,
            inscripciones: sec.inscripciones.filter((i) => i.estado === "activa"),
          },
        },
      };
    },

    "POST /academico/secciones": ({ body }) => {
      const periodo = periodos.find((p) => p.id === body.periodo_escolar_id) ?? periodos[0];
      let grado = null;
      let plan = null;
      for (const p of planes) {
        const g = p.grados.find((item) => item.id === body.grado_id);
        if (g) {
          grado = g;
          plan = p;
          break;
        }
      }
      const guia = profesores.find((p) => p.id === body.docente_guia_id) ?? null;
      const nueva = {
        id: nextSeccionId++,
        periodo_escolar_id: periodo.id,
        grado_id: body.grado_id,
        letra: String(body.letra).toUpperCase(),
        codigo: body.codigo ? String(body.codigo).toUpperCase() : null,
        capacidad: body.capacidad ?? null,
        docente_guia_id: guia?.id ?? null,
        activa: true,
        periodo_escolar: { id: periodo.id, nombre: periodo.nombre, estado: periodo.estado },
        grado: grado
          ? {
              id: grado.id,
              plan_estudio_id: plan.id,
              orden: grado.orden,
              nombre: grado.nombre,
              nombre_corto: grado.nombre_corto,
              es_egreso: grado.es_egreso,
            }
          : null,
        plan: plan
          ? { id: plan.id, nombre: plan.nombre, codigo_ministerio: plan.codigo_ministerio, nivel: plan.nivel, escala: plan.escala }
          : null,
        docente_guia: guia ? { id: guia.id, name: guia.name, username: guia.username, deleted_at: null } : null,
        inscripciones_count: 0,
        asignaciones_count: 0,
        pensum_count: grado?.pensum?.length ?? 0,
        pensum: grado?.pensum ?? [],
        asignaciones: [],
        inscripciones: [],
        updated_at: new Date().toISOString(),
      };
      secciones.push(nueva);
      return { status: 201, body: { status: 201, msg: "Sección creada", data: nueva } };
    },

    "PATCH /academico/secciones/{id}": ({ path, body }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      Object.assign(sec, body, { updated_at: new Date().toISOString() });
      if ("docente_guia_id" in body) {
        const guia = profesores.find((p) => p.id === body.docente_guia_id) ?? null;
        sec.docente_guia = guia ? { id: guia.id, name: guia.name, username: guia.username, deleted_at: null } : null;
      }
      return { body: { status: 200, msg: "Sección actualizada", data: sec } };
    },

    "DELETE /academico/secciones/{id}": ({ path }) => {
      const idx = secciones.findIndex((s) => s.id === idFromPath(path));
      if (idx === -1) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      secciones.splice(idx, 1);
      return { body: { status: 200, msg: "Sección eliminada" } };
    },

    "PUT /academico/secciones/{id}/asignaciones": ({ path, body }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      sec.asignaciones = (body.asignaciones ?? []).map((item) => {
        const mat = materias.find((m) => m.id === item.materia_id);
        const prof = profesores.find((p) => p.id === item.profesor_id);
        return {
          id: nextAsignacionId++,
          seccion_id: sec.id,
          materia_id: item.materia_id,
          profesor_id: item.profesor_id,
          materia: mat ?? null,
          profesor: prof ? { id: prof.id, name: prof.name, username: prof.username, deleted_at: null } : null,
        };
      });
      recalcSeccion(sec);
      return { body: { status: 200, msg: "Asignaciones de profesores actualizadas", data: sec.asignaciones } };
    },

    "GET /academico/secciones/{id}/inscripciones": ({ path, search }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      const estado = search.get("estado") ?? "activa";
      const list = estado === "todos" ? sec.inscripciones : sec.inscripciones.filter((i) => i.estado === estado);
      return { body: { status: 200, data: list } };
    },

    "POST /academico/secciones/{id}/inscripciones": ({ path, body }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      const created = [];
      const failed = [];

      for (const estId of body.estudiante_ids ?? []) {
        const est = estudiantes.find((e) => e.id === estId);
        if (!est) {
          failed.push({ estudiante_id: estId, reason: "El estudiante no existe" });
          continue;
        }
        if (sec.inscripciones.some((i) => i.estudiante_id === estId)) {
          failed.push({ estudiante_id: estId, reason: "El estudiante ya está inscrito en este periodo" });
          continue;
        }
        const insc = {
          id: nextInscripcionId++,
          periodo_escolar_id: sec.periodo_escolar_id,
          seccion_id: sec.id,
          estudiante_id: est.id,
          numero_lista: null,
          estado: "activa",
          fecha_inscripcion: body.fecha_inscripcion ?? "2026-09-20",
          inscrito_por: 1,
          retirado_at: null,
          observaciones: null,
          estudiante: {
            id: est.id,
            cedula: est.cedula,
            nacionalidad: est.nacionalidad,
            nombres: est.nombres,
            apellidos: est.apellidos,
            sexo: est.sexo,
            estado: est.estado,
          },
          materias_pendientes: [],
        };
        sec.inscripciones.push(insc);
        created.push(insc);
      }
      recalcSeccion(sec);
      return {
        body: {
          status: 200,
          msg: failed.length
            ? `Se inscribieron ${created.length} y ${failed.length} fueron omitidos`
            : `Se inscribieron ${created.length} estudiantes`,
          data: { created, failed },
        },
      };
    },

    "POST /academico/secciones/{id}/inscripciones/ordenar-lista": ({ path }) => {
      const sec = secciones.find((s) => s.id === idFromPath(path));
      if (!sec) return { status: 404, body: { status: 404, msg: "La sección no existe" } };
      const activas = sec.inscripciones
        .filter((i) => i.estado === "activa")
        .sort((a, b) =>
          `${a.estudiante.apellidos} ${a.estudiante.nombres}`.localeCompare(
            `${b.estudiante.apellidos} ${b.estudiante.nombres}`,
            "es",
          ),
        );
      activas.forEach((insc, idx) => {
        insc.numero_lista = idx + 1;
      });
      sec.inscripciones = [...activas, ...sec.inscripciones.filter((i) => i.estado !== "activa")];
      return { body: { status: 200, msg: "Lista ordenada alfabéticamente", data: activas } };
    },

    "PATCH /academico/inscripciones/{id}": ({ path, body }) => {
      const found = findInscripcion(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "La inscripción no existe" } };
      Object.assign(found.inscripcion, body);
      recalcSeccion(found.seccion);
      return { body: { status: 200, msg: "Inscripción actualizada", data: found.inscripcion } };
    },

    "DELETE /academico/inscripciones/{id}": ({ path }) => {
      const found = findInscripcion(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "La inscripción no existe" } };
      found.seccion.inscripciones = found.seccion.inscripciones.filter((i) => i.id !== found.inscripcion.id);
      recalcSeccion(found.seccion);
      return { body: { status: 200, msg: "Inscripción eliminada" } };
    },

    "POST /academico/inscripciones/{id}/materias-pendientes": ({ path, body }) => {
      const found = findInscripcion(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "La inscripción no existe" } };
      const mat = materias.find((m) => m.id === body.materia_id);
      let gradoOrigen = null;
      for (const p of planes) {
        const g = p.grados.find((item) => item.id === body.grado_origen_id);
        if (g) {
          gradoOrigen = g;
          break;
        }
      }
      const nueva = {
        id: nextPendienteId++,
        inscripcion_id: found.inscripcion.id,
        estudiante_id: found.inscripcion.estudiante_id,
        materia_id: body.materia_id,
        grado_origen_id: body.grado_origen_id,
        estado: "pendiente",
        resuelta_at: null,
        observaciones: body.observaciones ?? null,
        materia: mat ?? null,
        grado_origen: gradoOrigen
          ? { id: gradoOrigen.id, orden: gradoOrigen.orden, nombre: gradoOrigen.nombre, nombre_corto: gradoOrigen.nombre_corto }
          : null,
      };
      found.inscripcion.materias_pendientes.push(nueva);
      const activas = found.inscripcion.materias_pendientes.filter((p) => p.estado === "pendiente").length;
      const advertencias = activas > 2 ? ["El estudiante supera el límite orientativo de 2 materias pendientes."] : [];
      return {
        status: 201,
        body: { status: 201, msg: "Materia pendiente registrada", data: nueva, advertencias },
      };
    },

    "PATCH /academico/materias-pendientes/{id}": ({ path, body }) => {
      const found = findPendiente(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "La materia pendiente no existe" } };
      Object.assign(found.pendiente, body);
      return { body: { status: 200, msg: "Materia pendiente actualizada", data: found.pendiente } };
    },

    "DELETE /academico/materias-pendientes/{id}": ({ path }) => {
      const found = findPendiente(idFromPath(path));
      if (!found) return { status: 404, body: { status: 404, msg: "La materia pendiente no existe" } };
      found.inscripcion.materias_pendientes = found.inscripcion.materias_pendientes.filter((p) => p.id !== found.pendiente.id);
      return { body: { status: 200, msg: "Materia pendiente eliminada" } };
    },
  };
}
