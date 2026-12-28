/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * Redux
 */
import { useDispatch, useSelector } from "react-redux";
import { useSubscribePushMutation, useUnsubscribePushMutation } from "../../core/cuenta/cuentaApi";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import { removeLocal, writeLocal } from "../../components/utils/storage";
import { handleQueryError } from "../../store/services/ReduxDefault";
import {
  PUSH_USER_KEY,
  getBrowserSubscription,
  pushSupport,
  subscribeAndSend,
} from "../../sw/pushClient";

/**
 * Gestiona la suscripción Web Push de este dispositivo.
 * - `status`: `'unconfigured' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on'`
 * - El permiso solo se solicita dentro de `enable()` (gesto directo del usuario).
 * - Al activar guarda `PUSH_USER_KEY` en `localStorage`; al desactivar
 *   manualmente desde `/gedure/cuenta`, lo borra para no re-suscribir en silencio.
 */
export function usePushSubscription() {
  const dispatch = useDispatch();
  const vapidKey = useSelector((state) => state.auth.webpushServer);
  const userId = useSelector((state) => state.auth.user?.id);
  const [subscribePush] = useSubscribePushMutation();
  const [unsubscribePush] = useUnsubscribePushMutation();

  const support = pushSupport();
  const usable = Boolean(vapidKey) && support === "supported";

  const [subscribed, setSubscribed] = useState(null);
  const [denied, setDenied] = useState(
    () => support === "supported" && Notification.permission === "denied",
  );
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!usable) return undefined;
    let cancelled = false;
    getBrowserSubscription()
      .then((sub) => {
        if (!cancelled) setSubscribed(Boolean(sub));
      })
      .catch(() => {
        if (!cancelled) setSubscribed(false);
      });
    return () => {
      cancelled = true;
    };
  }, [usable]);

  const busy = working || (usable && subscribed === null);

  let status = "off";
  if (!vapidKey) status = "unconfigured";
  else if (support !== "supported") status = support;
  else if (subscribed) status = "on";
  else if (denied) status = "denied";

  const enable = async () => {
    if (!usable || working) return;
    setWorking(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setDenied(permission === "denied");
        if (permission !== "denied") {
          notify.info("No se activaron las notificaciones push.");
        }
        return;
      }
      setDenied(false);

      const done = await subscribeAndSend(vapidKey, async (body) => {
        const res = await subscribePush(body);
        if (res?.error) {
          handleQueryError(res, dispatch);
        }
        return res;
      });
      if (!done) return;

      writeLocal(PUSH_USER_KEY, userId);
      setSubscribed(true);
      notify.success("Notificaciones push activadas en este dispositivo.");
    } catch {
      notify.error("No se pudieron activar las notificaciones push en este dispositivo.");
    } finally {
      setWorking(false);
    }
  };

  const disable = async () => {
    if (!usable || working) return;
    setWorking(true);
    try {
      const subscription = await getBrowserSubscription();
      if (subscription) {
        const res = await unsubscribePush({ endpoint: subscription.endpoint });
        if (res?.error) {
          handleQueryError(res, dispatch);
          return;
        }
        await subscription.unsubscribe();
      }
      removeLocal(PUSH_USER_KEY);
      setSubscribed(false);
      notify.success("Notificaciones push desactivadas en este dispositivo.");
    } catch {
      notify.error("No se pudieron desactivar las notificaciones push en este dispositivo.");
    } finally {
      setWorking(false);
    }
  };

  return { status, busy, enable, disable };
}
