import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { notify } from "../components/notify/notify";
import { STORAGE_PREFIX, readLocal } from "../components/utils/storage";
import { useCanAccess } from "../hooks/auth/useCanAccess";
import { bindAudioUnlock, playNotificationSound } from "../notifications/notificationSound";
import { needs2FA } from "../store/reducers/auth/authReducer";
import {
  incrementUnreadCount,
  setRealtimeStatus,
} from "../store/reducers/realtime/realtimeReducer";
import {
  selectNotificationSound,
  updateUserConfig,
} from "../store/reducers/user/configReducer";
import { baseApi } from "../store/services/baseApi";
import {
  createUsuariosInvalidator,
  handleAcademicEvent,
  handlePermissionsUpdated,
  handleSessionRevoked,
  tagsForNotification,
  tagsForTrabajo,
} from "./realtimeHandlers";

const ACADEMIC_PERMISSIONS = [
  "notas.nota.show",
  "notas.nota.update",
  "academico.periodo.show",
  "academico.lapso.abrir",
  "academico.lapso.cerrar",
];

function buildEchoOptions(Pusher, apiKey) {
  const isHttps = window.location.protocol === "https:";
  const port = window.location.port
    ? Number(window.location.port)
    : isHttps
      ? 443
      : 80;

  return {
    broadcaster: "reverb",
    Pusher,
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: isHttps,
    enabledTransports: ["ws", "wss"],
    authEndpoint: "/api/broadcasting/auth",
    bearerToken: apiKey,
    auth: { headers: { Accept: "application/json" } },
  };
}

/**
 * Puente sin UI entre Laravel Reverb (Echo) y Redux/RTK Query.
 * - Carga `laravel-echo` y `pusher-js` con `import()` dinámico.
 * - Usa canales de presencia (`echo.join(...)`) para que Reverb registre el
 *   `user_id` de cada socket y `TerminateUserConnections` pueda cerrarlo.
 */
export default function RealtimeBridge({ echoFactory = null }) {
  const dispatch = useDispatch();
  const can = useCanAccess();
  const auth = useSelector((state) => state.auth.auth);
  const apiKey = useSelector((state) => state.auth.apiKey);
  const tokenCan = useSelector((state) => state.auth.token_can);
  const userId = useSelector((state) => state.auth.user?.id);
  const notificationSound = useSelector(selectNotificationSound);
  const soundEnabledRef = useRef(notificationSound);

  useEffect(() => {
    soundEnabledRef.current = notificationSound;
  }, [notificationSound]);

  useEffect(() => {
    function onStorage(e) {
      if (e.key !== null && e.key !== `${STORAGE_PREFIX}userConfig.notificationSound`) return;
      const value = readLocal("userConfig.notificationSound", false) === true;
      dispatch(updateUserConfig({ key: "notificationSound", value, notSave: true }));
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [dispatch]);

  const canAcademicChannel = can({ permission: ACADEMIC_PERMISSIONS });
  const canUsuariosChannel = can({ permission: "usuarios.usuario.show" });
  const isTestEnv = import.meta.env.MODE === "test";
  const hasReverbKey =
    Boolean(echoFactory) || (!isTestEnv && Boolean(import.meta.env.VITE_REVERB_APP_KEY));
  const ready = Boolean(auth && apiKey && !needs2FA(tokenCan) && userId && hasReverbKey);

  useEffect(() => {
    if (!ready || !notificationSound) return undefined;
    return bindAudioUnlock();
  }, [ready, notificationSound]);

  useEffect(() => {
    if (!ready) {
      dispatch(setRealtimeStatus("disconnected"));
      return undefined;
    }

    let instance = null;
    let connection = null;
    let cancelled = false;
    const usuariosInvalidator = createUsuariosInvalidator(dispatch);

    const handleStateChange = ({ current }) => {
      dispatch(setRealtimeStatus(current));
    };

    const bindChannels = (echo) => {
      const userChannel = echo.join(`App.Models.User.${userId}`);
      userChannel
        .listen(".permissions.updated", (payload) => handlePermissionsUpdated(dispatch, payload))
        .listen(".session.revoked", (payload) => handleSessionRevoked(dispatch, apiKey, payload))
        .listen(".trabajo.actualizado", (payload) => {
          const tags = tagsForTrabajo(payload);
          if (tags.length > 0) {
            dispatch(baseApi.util.invalidateTags(tags));
          }
        })
        .notification((notif) => {
          dispatch(incrementUnreadCount());
          dispatch(baseApi.util.invalidateTags(tagsForNotification(notif)));
          const title = notif?.title || "Nueva notificación";
          const text = notif?.body ? `${title}: ${notif.body}` : title;
          if (soundEnabledRef.current) {
            playNotificationSound();
          }
          if (notif?.data?.es_error) {
            notify.error(text);
          } else {
            notify.info(text);
          }
        });

      if (canAcademicChannel) {
        echo
          .join("academico.estado")
          .listen(".academico.estado.actualizado", (payload) => handleAcademicEvent(dispatch, payload));
      }

      if (canUsuariosChannel) {
        echo
          .join("usuarios.estado")
          .listen(".usuario.activado", (payload) => usuariosInvalidator.schedule(payload));
      }
    };

    (async () => {
      try {
        if (echoFactory) {
          instance = await echoFactory({ apiKey, userId });
        } else {
          const [{ default: Echo }, { default: Pusher }] = await Promise.all([
            import("laravel-echo"),
            import("pusher-js"),
          ]);
          if (cancelled) return;
          instance = new Echo(buildEchoOptions(Pusher, apiKey));
        }

        if (cancelled) {
          instance?.disconnect?.();
          return;
        }

        connection = instance.connector?.pusher?.connection;
        connection?.bind?.("state_change", handleStateChange);
        dispatch(setRealtimeStatus(connection?.state ?? "connecting"));
        bindChannels(instance);
      } catch (error) {
        if (cancelled) return;
        console.error("No se pudo iniciar la conexión en tiempo real", error);
        dispatch(setRealtimeStatus("failed"));
      }
    })();

    return () => {
      cancelled = true;
      usuariosInvalidator.cancel();
      if (instance) {
        connection?.unbind?.("state_change", handleStateChange);
        instance.leave?.(`App.Models.User.${userId}`);
        if (canAcademicChannel) {
          instance.leave?.("academico.estado");
        }
        if (canUsuariosChannel) {
          instance.leave?.("usuarios.estado");
        }
        instance.disconnect?.();
        dispatch(setRealtimeStatus("disconnected"));
      }
    };
  }, [ready, apiKey, userId, canAcademicChannel, canUsuariosChannel, echoFactory, dispatch]);

  return null;
}
