/**
 * React
 */
import { useEffect, useRef } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import { useRealtimeConnected } from "../../../hooks/realtime/useRealtimeConnected";
import { useGetConciliacionQuery } from "../finanzasApi";

const isActiva = (item) => item?.estado === "pendiente" || item?.estado === "procesando";

/**
 * Muestra el progreso de una conciliación bancaria en cola (Reverb en vivo, respaldo 4 s).
 */
export default function ConciliacionBanner({ conciliacionInicial, onFinished }) {
  const realtimeConnected = useRealtimeConnected();
  const initialActive = isActiva(conciliacionInicial);
  const { data: polled } = useGetConciliacionQuery(conciliacionInicial?.id, {
    skip: !conciliacionInicial?.id || !initialActive,
    pollingInterval: initialActive && !realtimeConnected ? 4000 : 0,
  });

  const item = polled?.id === conciliacionInicial?.id ? polled : conciliacionInicial;
  const enCurso = isActiva(item);
  const prevRef = useRef(enCurso);

  useEffect(() => {
    if (prevRef.current && !enCurso) {
      onFinished?.();
    }
    prevRef.current = enCurso;
  }, [enCurso, onFinished]);

  if (!item) return null;

  if (enCurso) {
    return (
      <Box
        role="status"
        sx={{
          p: 2,
          border: 1,
          borderColor: "info.main",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Stack spacing={1}>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
            Conciliando estado de cuenta: {item.archivo_nombre}…
          </Typography>
          <LinearProgress aria-label="Progreso de conciliación bancaria" sx={{ height: 6, borderRadius: 1 }} />
        </Stack>
      </Box>
    );
  }

  if (item.estado === "fallido") {
    return (
      <Alert severity="error">
        {item.error || `La conciliación «${item.archivo_nombre}» terminó con errores.`}
      </Alert>
    );
  }

  return null;
}
