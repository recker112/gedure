import { useEffect, useRef } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRealtimeConnected } from "../../../hooks/realtime/useRealtimeConnected";
import { useGetBoletaLoteQuery } from "../documentosApi";
import { LAPSO_HASTA_LABELS } from "../documentosLabels";

/** Muestra el progreso del último lote de boletas (Reverb en vivo, respaldo 4 s si cae el socket). */
export default function BoletaLoteBanner({ loteInicial, onFinished }) {
  const realtimeConnected = useRealtimeConnected();
  const initialActive = Boolean(loteInicial?.en_curso);
  const { data: polled } = useGetBoletaLoteQuery(loteInicial?.id, {
    skip: !loteInicial?.id || !initialActive,
    pollingInterval: initialActive && !realtimeConnected ? 4000 : 0,
  });

  const lote = polled?.id === loteInicial?.id ? polled : loteInicial;
  const enCurso = Boolean(lote?.en_curso);
  const prevEnCursoRef = useRef(enCurso);

  useEffect(() => {
    if (prevEnCursoRef.current && !enCurso) {
      onFinished?.();
    }
    prevEnCursoRef.current = enCurso;
  }, [enCurso, onFinished]);

  if (!lote) return null;

  const corte = LAPSO_HASTA_LABELS[lote.lapso_hasta] ?? `${lote.lapso_hasta}.º lapso`;

  if (enCurso) {
    const total = lote.total ?? 0;
    const procesadas = lote.procesadas ?? 0;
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
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Generando boletas en cola ({corte})…
            </Typography>
            <Typography variant="caption" color="textSecondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
              {procesadas} / {total} procesadas
            </Typography>
          </Stack>
          <LinearProgress
            variant={procesadas > 0 && total > 0 ? "determinate" : "indeterminate"}
            value={pct}
            aria-label="Progreso del lote de boletas"
            sx={{ height: 6, borderRadius: 1 }}
          />
        </Stack>
      </Box>
    );
  }

  if (lote.estado === "fallido") {
    return (
      <Alert severity="error">
        {lote.error || "El último lote de generación de boletas terminó con errores."}
      </Alert>
    );
  }

  if (lote.estado === "completado" && lote.fallidas > 0) {
    return (
      <Alert severity="warning">
        El lote ({corte}) finalizó con {lote.fallidas} boleta{lote.fallidas === 1 ? "" : "s"} con error.
        Puedes reintentarlas individualmente o volver a ejecutar el lote.
      </Alert>
    );
  }

  return null;
}
