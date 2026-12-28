/**
 * React
 */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

/**
 * API
 */
import { useMarcarNotificacionLeidaMutation } from "../../store/services/notificaciones/notificacionesApi";

/** Mensaje enviado por `public/gedure-sw.js` al pulsar una notificación con la app abierta. */
export const PUSH_CLICK = "gd:push-click";

const isInternalPath = (url) =>
  typeof url === "string" && url.startsWith("/") && !url.startsWith("//");

/**
 * Escucha `gd:push-click` desde el service worker, navega dentro de la SPA y
 * marca la notificación como leída si incluye `id`.
 */
export default function usePushClickBridge() {
  const navigate = useNavigate();
  const [marcarLeida] = useMarcarNotificacionLeidaMutation();

  useEffect(() => {
    const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : undefined;
    if (!sw) return undefined;

    const onMessage = (event) => {
      const data = event?.data;
      if (data?.type !== PUSH_CLICK || !isInternalPath(data.url)) return;
      navigate(data.url);
      if (data.id) {
        marcarLeida(data.id);
      }
    };

    sw.addEventListener("message", onMessage);
    return () => sw.removeEventListener("message", onMessage);
  }, [navigate, marcarLeida]);
}
