import { notify } from "../components/notify/notify";
import { logoutApp, updateUserData } from "../store/reducers/auth/authReducer";
import { setLastAcademicEvent } from "../store/reducers/realtime/realtimeReducer";
import { baseApi } from "../store/services/baseApi";

const REVOCATION_MESSAGES = {
  suspended: "Tu cuenta fue suspendida.",
  offboarded: "Tu cuenta fue dada de baja.",
  closed: "Tus sesiones fueron cerradas por administración.",
  email_changed: "Tu correo fue actualizado; inicia sesión nuevamente.",
  password_changed: "Tu contraseña cambió; inicia sesión nuevamente.",
  password_reset: "Tu contraseña se restableció; inicia sesión nuevamente.",
  other: "Esta sesión fue cerrada desde otro dispositivo.",
  others: "Esta sesión fue cerrada desde otro dispositivo.",
};

/** Extrae el id numérico del token Sanctum (`{id}|gedure_...`). */
export function tokenIdFromApiKey(apiKey) {
  if (typeof apiKey !== "string") return null;
  const idx = apiKey.indexOf("|");
  if (idx <= 0) return null;
  const parsed = Number.parseInt(apiKey.slice(0, idx), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Aplica cambios de roles/permisos recibidos por `.permissions.updated`. */
export function handlePermissionsUpdated(dispatch, payload) {
  if (!payload || typeof payload !== "object") return;
  dispatch(updateUserData(payload));
  notify.info("Tus permisos han sido actualizados.");
}

/** Cierra la sesión local si `.session.revoked` afecta al token actual. */
export function handleSessionRevoked(dispatch, apiKey, payload) {
  if (!payload || typeof payload !== "object") return false;
  const currentId = tokenIdFromApiKey(apiKey);
  const affected =
    payload.all === true ||
    (currentId !== null &&
      Array.isArray(payload.token_ids) &&
      payload.token_ids.map(Number).includes(currentId));

  if (!affected) return false;

  const message = REVOCATION_MESSAGES[payload.reason];
  if (message) {
    notify.warning(message);
  }
  dispatch(logoutApp());
  return true;
}

/** Tags de RTK Query que invalida un evento `.trabajo.actualizado`. */
export function tagsForTrabajo(payload) {
  if (!payload?.tipo) return [];
  const id = Number(payload.id);
  const hasId = Number.isInteger(id) && id > 0;
  const finished = payload.en_curso === false;

  switch (payload.tipo) {
    case "importacion":
      return [
        ...(hasId ? [{ type: "Importacion", id }] : []),
        ...(finished
          ? [
              { type: "Importacion", id: "LIST" },
              { type: "Usuario", id: "LIST" },
              { type: "Estudiante", id: "LIST" },
            ]
          : []),
      ];
    case "boleta_lote":
      return [
        ...(hasId ? [{ type: "Boleta", id: `LOTE-${id}` }] : []),
        ...(finished ? [{ type: "Boleta", id: "LIST" }, "Boleta"] : []),
      ];
    case "documento_oficial":
      return [
        ...(hasId ? [{ type: "DocumentoOficial", id }] : []),
        ...(finished ? [{ type: "DocumentoOficial", id: "LIST" }] : []),
      ];
    case "deuda_lote":
      return [
        ...(hasId ? [{ type: "DeudaLote", id }] : []),
        ...(finished ? ["DeudaLote", "Deuda", "Monedero", "Morosidad", "MisFinanzas", "Boleta"] : []),
      ];
    case "conciliacion_bancaria":
      return [
        ...(hasId ? [{ type: "ConciliacionBancaria", id }] : []),
        ...(finished
          ? ["ConciliacionBancaria", "MovimientoBancario", "PagoReportado", "MisPagos", "Monedero", "Deuda", "Morosidad", "MisFinanzas"]
          : []),
      ];
    case "comunicado":
      return [
        ...(hasId ? [{ type: "Comunicado", id }] : []),
        ...(finished ? ["Comunicado", "Cartelera"] : []),
      ];
    default:
      return [];
  }
}

/** Tags de solo lectura afectados por una notificación recibida en vivo. */
export function tagsForNotification(notif) {
  const tags = [
    { type: "Notificacion", id: "LIST" },
    { type: "Notificacion", id: "COUNT" },
  ];

  switch (notif?.type) {
    case "boleta_publicada":
      tags.push("MisEstudiantes", "Boleta");
      break;
    case "pago_reportado":
      tags.push("PagoReportado");
      break;
    case "pago_verificado":
    case "pago_rechazado":
      tags.push("MisPagos", "MisFinanzas", "PagoReportado", "MisEstudiantes");
      break;
    case "deuda_creada":
      tags.push("MisFinanzas", "MisEstudiantes");
      break;
    case "comunicado_publicado":
      tags.push("Cartelera");
      break;
    case "soporte_creado":
    case "soporte_respondido":
      tags.push("Soporte");
      break;
    case "preseleccion_recibida":
      tags.push("SolicitudPreseleccion", "ConvocatoriaPreseleccion");
      break;
    case "cuenta_activada": {
      const userId = Number(notif?.data?.user_id);
      tags.push({ type: "Usuario", id: "LIST" });
      if (Number.isInteger(userId) && userId > 0) {
        tags.push({ type: "Usuario", id: userId }, { type: "Actividad", id: userId });
      }
      break;
    }
    default:
      break;
  }

  return tags;
}

/**
 * Registra el cambio académico remoto y refresca vistas generales SIN invalidar
 * `PLANILLA-*` ni `Cuaderno` para no pisar borradores sin guardar del docente.
 */
export function handleAcademicEvent(dispatch, payload, now = Date.now()) {
  if (!payload || typeof payload !== "object") return;
  dispatch(setLastAcademicEvent({ ...payload, at: now }));

  const tags = [
    { type: "Periodo", id: "LIST" },
    { type: "Nota", id: "PANEL" },
    "Boleta",
  ];
  if (payload.periodo_id) {
    tags.push({ type: "Periodo", id: Number(payload.periodo_id) });
  }
  dispatch(baseApi.util.invalidateTags(tags));
}

export const USUARIOS_INVALIDATE_DEBOUNCE_MS = 1500;

/**
 * Agrupa eventos silenciosos `.usuario.activado` en una sola invalidación de
 * RTK Query durante una ventana de `delayMs` ms (p. ej. en activaciones de
 * una importación masiva).
 */
export function createUsuariosInvalidator(dispatch, delayMs = USUARIOS_INVALIDATE_DEBOUNCE_MS) {
  let timer = null;
  const pendingIds = new Set();

  const flush = () => {
    timer = null;
    const tags = [{ type: "Usuario", id: "LIST" }];
    for (const id of pendingIds) {
      tags.push({ type: "Usuario", id }, { type: "Actividad", id });
    }
    pendingIds.clear();
    dispatch(baseApi.util.invalidateTags(tags));
  };

  return {
    schedule(payload) {
      const id = Number(payload?.user_id);
      if (Number.isInteger(id) && id > 0) {
        pendingIds.add(id);
      }
      if (timer === null) {
        timer = setTimeout(flush, delayMs);
      }
    },
    cancel() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pendingIds.clear();
    },
  };
}
