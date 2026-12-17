import {
  useBajaUsuarioMutation,
  useCerrarSesionesMutation,
  useReactivarUsuarioMutation,
  useReenviarActivacionMutation,
  useRestaurarUsuarioMutation,
  useSuspenderUsuarioMutation,
} from "../../usuariosApi";

/**
 * Agrupa las mutaciones de seguridad/estado de una cuenta y expone un único
 * ejecutor `runAction(type, { motivo })` junto al estado `busy`.
 */
export function useSeguridadActions(usuarioId) {
  const [reenviarActivacion, reenviarState] = useReenviarActivacionMutation();
  const [cerrarSesiones, sesionesState] = useCerrarSesionesMutation();
  const [suspenderUsuario, suspenderState] = useSuspenderUsuarioMutation();
  const [reactivarUsuario, reactivarState] = useReactivarUsuarioMutation();
  const [bajaUsuario, bajaState] = useBajaUsuarioMutation();
  const [restaurarUsuario, restaurarState] = useRestaurarUsuarioMutation();

  const busy =
    reenviarState.isLoading ||
    sesionesState.isLoading ||
    suspenderState.isLoading ||
    reactivarState.isLoading ||
    bajaState.isLoading ||
    restaurarState.isLoading;

  const runAction = async (type, { motivo = "" } = {}) => {
    const id = usuarioId;
    if (type === "activacion") return reenviarActivacion({ id }).unwrap();
    if (type === "sesiones") return cerrarSesiones({ id }).unwrap();
    if (type === "suspender") return suspenderUsuario({ id, motivo: motivo.trim() || undefined }).unwrap();
    if (type === "reactivar") return reactivarUsuario({ id }).unwrap();
    if (type === "baja") return bajaUsuario({ id }).unwrap();
    if (type === "restaurar") return restaurarUsuario({ id }).unwrap();
    return null;
  };

  return { runAction, busy };
}
