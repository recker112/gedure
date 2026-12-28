/**
 * React Router
 */
import { Outlet } from "react-router-dom";

/**
 * Layout de la rama privada. Va SIEMPRE dentro de <AuthProtect /> (ver
 * router/routes.jsx), así que solo se monta con una sesión que ya superó el
 * 2FA.
 *
 * El socket en tiempo real (`RealtimeBridge` y `EchoStatus`) vive en
 * `RootLayout` para mantenerse abierto también cuando el usuario autenticado
 * visita la web pública sin desconectarse ni perder notificaciones.
 */
export default function AuthLayout() {
  return <Outlet />;
}
