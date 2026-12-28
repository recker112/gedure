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
import { useGetLoteDeudaQuery } from "../finanzasApi";

const isActivo = (lote) => lote?.estado === "pendiente" || lote?.estado === "procesando";

/**
 * Muestra el progreso de un lote de deudas (Reverb en vivo, respaldo 4 s si cae el socket).
 */
export default function LoteDeudaBanner({ loteInicial, onFinished }) {
  const realtimeConnected = useRealtimeConnected();
  const initialActive = isActivo(loteInicial);
  const { data: polled } = useGetLoteDeudaQuery(loteInicial?.id, {
    skip: !loteInicial?.id || !initialActive,
    pollingInterval: initialActive && !realtimeConnected ? 4000 : 0,
  });

  const lote = polled?.id === loteInicial?.id ? polled : loteInicial;
  const enCurso = isActivo(lote);
  const prevEnCursoRef = useRef(enCurso);

  useEffect(() => {
    if (prevEnCursoRef.current && !enCurso) {
      onFinished?.();
    }
    prevEnCursoRef.current = enCurso;
  }, [enCurso, onFinished]);

  if (!lote) return null;

  if (enCurso) {
    const total = Number(lote.total_objetivo ?? 0);
    const procesadas = Number(lote.creadas ?? 0) + Number(lote.omitidas ?? 0) + Number(lote.fallidas ?? 0);
    const pct = total > 0 ? Math.min(100, Math.round((procesadas / total) * 100)) : 0;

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
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
              Procesando lote en cola: {lote.descripcion}…
            </Typography>
            <Typography variant="caption" color="textSecondary" sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {total > 0 ? `${procesadas} / ${total} procesadas` : "En espera de ejecución"}
            </Typography>
          </Stack>
          <LinearProgress
            variant={total > 0 && procesadas > 0 ? "determinate" : "indeterminate"}
            value={pct}
            aria-label="Progreso del lote de deudas"
            sx={{ height: 6, borderRadius: 1 }}
          />
        </Stack>
      </Box>
    );
  }

  if (lote.estado === "fallido") {
    return (
      <Alert severity="error">
        {lote.error || `El lote «${lote.descripcion}» terminó con errores.`}
      </Alert>
    );
  }

  return null;
}
