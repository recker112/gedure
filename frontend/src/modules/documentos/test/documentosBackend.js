import { serveAuth } from "../../../test/authBackend";
import { PLANTEL_FIXTURE, PLANTILLAS_FIXTURE } from "./fixtures";

export { PLANTEL_FIXTURE, PLANTILLAS_FIXTURE } from "./fixtures";

/**
 * Simula los endpoints del módulo Documentos + Auth con estado fresco por test.
 */
export function serveDocumentos(overrides = {}) {
  let plantel = {
    ...PLANTEL_FIXTURE,
    actualizada_por: PLANTEL_FIXTURE.actualizada_por ? { ...PLANTEL_FIXTURE.actualizada_por } : null,
  };

  const plantillas = PLANTILLAS_FIXTURE.map((p) => ({
    ...p,
    variables_detectadas: [...p.variables_detectadas],
    variables_desconocidas: [...p.variables_desconocidas],
    marcadores_disponibles: p.marcadores_disponibles.map((g) => ({
      ...g,
      marcadores: g.marcadores.map((m) => ({ ...m })),
    })),
    actualizada_por: p.actualizada_por ? { ...p.actualizada_por } : null,
  }));

  const findPlantilla = (path) => {
    const id = Number.parseInt(path.split("/")[3], 10);
    return plantillas.find((p) => p.id === id);
  };

  return serveAuth({
    "GET /documentos/plantel": () => ({
      body: { status: 200, data: { ...plantel } },
    }),

    "PUT /documentos/plantel": ({ body }) => {
      plantel = {
        ...plantel,
        ...body,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Datos del plantel actualizados correctamente.",
          data: { ...plantel },
        },
      };
    },

    "GET /documentos/plantel/escudo": () => ({
      status: 200,
      body: "PNG",
    }),

    "POST /documentos/plantel/escudo": ({ body }) => {
      const escudo = body instanceof FormData ? body.get("escudo") : null;
      if (!escudo) {
        return {
          status: 422,
          body: { status: 422, msg: "Debes adjuntar una imagen.", errors: { escudo: ["Campo requerido"] } },
        };
      }
      plantel = {
        ...plantel,
        tiene_escudo: true,
        tiene_escudo_personalizado: true,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Escudo del plantel actualizado correctamente.",
          data: { ...plantel },
        },
      };
    },

    "DELETE /documentos/plantel/escudo": () => {
      plantel = {
        ...plantel,
        tiene_escudo: true,
        tiene_escudo_personalizado: false,
        actualizada_por: { id: 1, name: "Administrador" },
        updated_at: new Date().toISOString(),
      };
      return {
        body: {
          status: 200,
          msg: "Escudo base restaurado correctamente.",
          data: { ...plantel },
        },
      };
    },

    "GET /documentos/plantillas": () => ({
      body: {
        status: 200,
        data: plantillas.map((p) => ({
          ...p,
          variables_detectadas: [...p.variables_detectadas],
          variables_desconocidas: [...p.variables_desconocidas],
        })),
      },
    }),

    "POST /documentos/plantillas/{id}/archivo": ({ path, body }) => {
      const plantilla = findPlantilla(path);
      if (!plantilla) return { status: 404, body: { status: 404, msg: "Plantilla no encontrada." } };
      const archivo = body instanceof FormData ? body.get("archivo") : null;
      if (!archivo) {
        return {
          status: 422,
          body: { status: 422, msg: "Debes adjuntar un archivo .docx.", errors: { archivo: ["Campo requerido"] } },
        };
      }
      plantilla.es_personalizada = true;
      plantilla.nombre_original = archivo.name ?? "personalizada.docx";
      plantilla.variables_detectadas = ["plantel_nombre", "director_nombre", "est_num"];
      plantilla.variables_desconocidas = [];
      plantilla.actualizada_por = { id: 1, name: "Administrador" };
      plantilla.updated_at = new Date().toISOString();
      return {
        body: {
          status: 200,
          msg: "Plantilla actualizada correctamente.",
          data: { ...plantilla },
        },
      };
    },

    "DELETE /documentos/plantillas/{id}/archivo": ({ path }) => {
      const plantilla = findPlantilla(path);
      if (!plantilla) return { status: 404, body: { status: 404, msg: "Plantilla no encontrada." } };
      plantilla.es_personalizada = false;
      plantilla.nombre_original = null;
      plantilla.variables_desconocidas = [];
      plantilla.actualizada_por = { id: 1, name: "Administrador" };
      plantilla.updated_at = new Date().toISOString();
      return {
        body: {
          status: 200,
          msg: "Plantilla base restaurada correctamente.",
          data: { ...plantilla },
        },
      };
    },

    "GET /documentos/plantillas/{id}/descargar": () => ({
      status: 200,
      body: "DOCX",
    }),

    ...overrides,
  });
}
