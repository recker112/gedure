/**
 * React
 */
import { useEffect } from "react";

/**
 * Redux
 */
import { useSelector } from "react-redux";
import { useSubscribePushMutation } from "../../core/cuenta/cuentaApi";

/**
 * Components
 */
import { readLocal } from "../../components/utils/storage";
import {
  PUSH_USER_KEY,
  getBrowserSubscription,
  pushSupport,
  subscribeAndSend,
  toApiBody,
  unsubscribeBrowser,
} from "../../sw/pushClient";

/**
 * Sincroniza la suscripción Web Push de este dispositivo al iniciar sesión.
 * Nunca pide permiso: solo actúa cuando `Notification.permission === "granted"`.
 *
 * - Suscripción existente y `push.user === userId`: reenvía al backend para
 *   ligarla al token Sanctum actual (idempotente).
 * - Suscripción existente de otro usuario o sin `push.user`: la anula.
 * - Sin suscripción pero `push.user === userId` (volvió a entrar tras cerrar
 *   sesión): se re-suscribe en silencio sin diálogo.
 */
export default function usePushSync() {
  const vapidKey = useSelector((state) => state.auth.webpushServer);
  const userId = useSelector((state) => state.auth.user?.id);
  const [subscribePush] = useSubscribePushMutation();

  useEffect(() => {
    if (!vapidKey || userId == null) return undefined;
    if (pushSupport() !== "supported" || Notification.permission !== "granted") {
      return undefined;
    }

    let cancelled = false;

    const sync = async () => {
      const savedUser = readLocal(PUSH_USER_KEY, null);
      const mine = savedUser !== null && String(savedUser) === String(userId);
      const subscription = await getBrowserSubscription();
      if (cancelled) return;

      if (subscription && mine) {
        await subscribePush(toApiBody(subscription));
      } else if (subscription) {
        await unsubscribeBrowser();
      } else if (mine) {
        await subscribeAndSend(vapidKey, (body) => subscribePush(body));
      }
    };

    sync().catch((err) => {
      console.warn("No se pudo sincronizar Web Push:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [vapidKey, userId, subscribePush]);
}
