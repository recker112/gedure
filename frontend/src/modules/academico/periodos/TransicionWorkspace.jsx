/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";

/**
 * Module
 */
import { useEjecutarTransicionPeriodoMutation } from "../academicoApi";
import TransicionSeccionCard from "./TransicionSeccionCard";

function buildInitialDecisiones(preview) {
  const map = {};
  for (const sec of preview?.secciones_origen ?? []) {
    for (const insc of sec.inscripciones) {
      if (insc.ya_inscrito_destino) continue;
      const resultado =
        insc.accion_sugerida === "egresada"
          ? "egresada"
          : insc.accion_sugerida === "repitiente"
            ? "repitiente"
            : "promovida";
      const sugeridas = Array.isArray(insc.materias_pendientes_sugeridas)
        ? insc.materias_pendientes_sugeridas.map((m) => (typeof m === "object" ? m.id : m)).filter(Boolean)
        : [];
      map[insc.inscripcion_id] = {
        inscripcion_id: insc.inscripcion_id,
        resultado,
        seccion_destino_id:
          resultado === "promovida" || resultado === "repitiente"
            ? (insc.seccion_destino_sugerida_id ?? null)
            : null,
        materias_pendientes: resultado === "promovida" ? sugeridas : [],
      };
    }
  }
  return map;
}

/**
 * Área de trabajo editable de la transición de periodo: KPIs, tarjetas de
 * decisiones por sección, barra de ejecución y confirmación final.
 */
export default function TransicionWorkspace({
  preview,
  periodoOrigen,
  periodoDestino,
  lapsosIncompletos,
  canCopySecciones,
  onOpenCopy,
  onExecuted,
}) {
  const [decisiones, setDecisiones] = useState(() => buildInitialDecisiones(preview));
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [ejecutarTransicion, { isLoading: executing }] = useEjecutarTransicionPeriodoMutation();

  const listaDecisiones = Object.values(decisiones);
  const faltantes = listaDecisiones.filter(
    (d) => (d.resultado === "promovida" || d.resultado === "repitiente") && !d.seccion_destino_id,
  );
  const sinSeccionesDestino = (preview.secciones_destino ?? []).length === 0;

  const updateDecision = (inscripcionId, patch) => {
    setDecisiones((prev) => ({
      ...prev,
      [inscripcionId]: { ...prev[inscripcionId], ...patch },
    }));
  };

  const handleConfirm = async () => {
    const payload = listaDecisiones.map((d) => ({
      inscripcion_id: d.inscripcion_id,
      resultado: d.resultado,
      ...(d.resultado === "promovida" || d.resultado === "repitiente"
        ? { seccion_destino_id: d.seccion_destino_id }
        : {}),
      ...(d.materias_pendientes.length > 0 ? { materias_pendientes: d.materias_pendientes } : {}),
    }));

    const res = await ejecutarTransicion({
      periodoOrigenId: periodoOrigen.id,
      periodo_destino_id: periodoDestino.id,
      decisiones: payload,
    });
    if (!res.error) {
      setConfirmOpen(false);
      onExecuted(res.data?.data ?? { processed: [], skipped: [], failed: [], advertencias: [] });
    }
  };

  if ((preview.secciones_origen ?? []).length === 0) {
    return (
      <EmptyState
        icon={SwapHorizOutlinedIcon}
        title="No hay inscripciones activas por transicionar"
        text={`El periodo ${periodoOrigen.nombre} no tiene estudiantes con inscripción activa pendientes de transición.`}
      />
    );
  }

  return (
    <Stack spacing={3}>
      {sinSeccionesDestino && (
        <Alert
          severity="info"
          action={
            canCopySecciones ? (
              <Button
                color="inherit"
                size="small"
                startIcon={<ContentCopyOutlinedIcon />}
                onClick={onOpenCopy}
              >
                Copiar secciones
              </Button>
            ) : undefined
          }
        >
          El periodo destino <strong>{periodoDestino.nombre}</strong> aún no tiene secciones creadas.{" "}
          {canCopySecciones
            ? `Puedes copiarlas en un clic desde ${periodoOrigen.nombre} para preseleccionar los destinos automáticamente.`
            : "Crea primero las secciones del periodo destino."}
        </Alert>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ flexWrap: "wrap" }}>
        {[
          { label: "Inscripciones activas", value: preview.resumen?.total_activas ?? 0 },
          { label: "Promoción automática", value: preview.resumen?.a_promover ?? 0 },
          { label: "Elegir mención (6.º)", value: preview.resumen?.a_elegir_plan ?? 0 },
          { label: "Egresan", value: preview.resumen?.a_egresar ?? 0 },
        ].map((kpi) => (
          <Box
            key={kpi.label}
            sx={{
              flex: "1 1 160px",
              p: 2,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.25,
              bgcolor: "background.surface",
            }}
          >
            <Typography variant="caption" color="textSecondary">
              {kpi.label}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.25 }}>
              {kpi.value}
            </Typography>
          </Box>
        ))}
      </Stack>

      <Stack spacing={2.5}>
        {preview.secciones_origen.map((sec) => (
          <TransicionSeccionCard
            key={sec.seccion_id}
            seccion={sec}
            seccionesDestino={preview.secciones_destino ?? []}
            decisiones={decisiones}
            disabled={executing}
            onChangeDecision={updateDecision}
          />
        ))}
      </Stack>

      <Box
        sx={{
          p: 2.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { sm: "center" },
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {lapsosIncompletos
              ? `Cierra los 3 lapsos de ${periodoOrigen.nombre} antes de ejecutar la transición`
              : listaDecisiones.length === 0
                ? "Todos los estudiantes ya fueron inscritos en el periodo destino"
                : faltantes.length > 0
                  ? `Falta asignar sección destino a ${faltantes.length} estudiante${faltantes.length === 1 ? "" : "s"}`
                  : `Listo para procesar ${listaDecisiones.length} estudiante${listaDecisiones.length === 1 ? "" : "s"}`}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            La operación es idempotente: los estudiantes ya inscritos en {periodoDestino.nombre} se omiten sin duplicar.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<SwapHorizOutlinedIcon />}
          disabled={lapsosIncompletos || listaDecisiones.length === 0 || faltantes.length > 0 || executing}
          onClick={() => setConfirmOpen(true)}
          sx={{ flexShrink: 0 }}
        >
          Ejecutar transición
        </Button>
      </Box>

      <ConfirmDialog
        open={confirmOpen}
        title={`Ejecutar transición ${periodoOrigen.nombre} → ${periodoDestino.nombre}`}
        text={`Se procesarán ${listaDecisiones.length} inscripciones: los promovidos y repitientes quedarán inscritos en ${periodoDestino.nombre}, y los egresados pasarán a estado egresado.`}
        confirmLabel="Confirmar transición"
        loading={executing}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </Stack>
  );
}
