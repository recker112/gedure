import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Fade from "@mui/material/Fade";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import { selectRealtimeStatus } from "../store/reducers/realtime/realtimeReducer";

const DOWN = ["unavailable", "failed"];
const GRACE = 5000;
const RESTORED = 3000;

/**
 * Aviso flotante de pérdida y recuperación de conexión en tiempo real.
 * - Gracia de 5 s (`GRACE`) para no parpadear ante microcortes de red.
 * - No avisa en el arranque inicial salvo que el driver reporte `unavailable`/`failed`.
 * - Al reconectar (solo si el aviso llegó a mostrarse) confirma por 3 s (`RESTORED`).
 */
export default function EchoStatus() {
  const status = useSelector(selectRealtimeStatus);
  const [everConnected, setEverConnected] = useState(false);
  const [down, setDown] = useState(false);
  const [restored, setRestored] = useState(false);

  const connected = status === "connected";
  const failing = DOWN.includes(status) || (everConnected && !connected);

  if (connected && !everConnected) {
    setEverConnected(true);
  }

  if (!failing && down) {
    setDown(false);
    setRestored(true);
  }

  useEffect(() => {
    if (!failing || down) return undefined;
    const appear = setTimeout(() => setDown(true), GRACE);
    return () => clearTimeout(appear);
  }, [failing, down]);

  useEffect(() => {
    if (!restored) return undefined;
    const hide = setTimeout(() => setRestored(false), RESTORED);
    return () => clearTimeout(hide);
  }, [restored]);

  if (!down && !restored) return null;

  return (
    <Fade in>
      <Alert
        role="status"
        variant="filled"
        severity={down ? "warning" : "success"}
        icon={down ? <CloudOffIcon /> : <CloudDoneIcon />}
        sx={{
          position: "fixed",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: (theme) => theme.zIndex.drawer + 2,
          boxShadow: 3,
          maxWidth: "calc(100vw - 32px)",
        }}
      >
        {down
          ? "Sin conexión en tiempo real. Reintentando..."
          : "Conexión restablecida"}
      </Alert>
    </Fade>
  );
}
