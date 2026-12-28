/**
 * React
 */
import { useSelector } from "react-redux";
import { Outlet, ScrollRestoration } from "react-router-dom";

/**
 * Components
 */
import usePushClickBridge from "../../hooks/push/usePushClickBridge";
import usePushSync from "../../hooks/push/usePushSync";
import EchoStatus from "../../realtime/EchoStatus";
import RealtimeBridge from "../../realtime/RealtimeBridge";
import { needs2FA } from "../../store/reducers/auth/authReducer";
import NavigationProgress from "./NavigationProgress";

/** Efectos de Web Push activos únicamente con sesión completa. */
function SessionPushEffects() {
  usePushSync();
  usePushClickBridge();
  return <EchoStatus />;
}

/**
 * Raíz de todas las rutas. ScrollRestoration lleva al inicio de la página en
 * cada navegación nueva y restaura la posición al volver atrás.
 *
 * `RealtimeBridge` vive aquí para que el usuario autenticado conserve el socket
 * abierto al navegar entre el panel y la web pública. `EchoStatus` y los hooks
 * de Web Push solo se montan con sesión completa para no mostrar falsos avisos
 * ni sincronizar suscripciones al cerrar sesión.
 */
export default function RootLayout() {
  const hasFullSession = useSelector((state) =>
    Boolean(
      state.auth.auth &&
        state.auth.apiKey &&
        !needs2FA(state.auth.token_can) &&
        state.auth.user?.id,
    ),
  );

  return (
    <>
      <RealtimeBridge />
      {hasFullSession && <SessionPushEffects />}
      <NavigationProgress />
      <ScrollRestoration />
      <Outlet />
    </>
  );
}
