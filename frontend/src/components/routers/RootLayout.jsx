/**
 * React
 */
import { useSelector } from "react-redux";
import { Outlet, ScrollRestoration } from "react-router-dom";

/**
 * Components
 */
import EchoStatus from "../../realtime/EchoStatus";
import RealtimeBridge from "../../realtime/RealtimeBridge";
import { needs2FA } from "../../store/reducers/auth/authReducer";
import NavigationProgress from "./NavigationProgress";

/**
 * Raíz de todas las rutas. ScrollRestoration lleva al inicio de la página en
 * cada navegación nueva y restaura la posición al volver atrás.
 *
 * `RealtimeBridge` vive aquí para que el usuario autenticado conserve el socket
 * abierto al navegar entre el panel y la web pública. `EchoStatus` solo se
 * monta con sesión completa para no mostrar falsos avisos al cerrar sesión.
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
      {hasFullSession && <EchoStatus />}
      <NavigationProgress />
      <ScrollRestoration />
      <Outlet />
    </>
  );
}
