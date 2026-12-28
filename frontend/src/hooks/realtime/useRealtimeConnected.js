import { useSelector } from "react-redux";
import { selectRealtimeConnected } from "../../store/reducers/realtime/realtimeReducer";

/**
 * Indica si la conexión WebSocket con Reverb está activa.
 * Los banners de procesos en cola lo usan para desactivar el sondeo cuando el
 * socket entrega eventos en vivo y mantener respaldo (4 s) si se desconecta.
 */
export function useRealtimeConnected() {
  return useSelector(selectRealtimeConnected);
}
