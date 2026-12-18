/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import {
  useEjecutarTransicionPeriodoMutation,
  useGetPeriodosQuery,
  useGetTransicionPeriodoQuery,
} from "../academicoApi";
import { ESTADO_PERIODO_META } from "../academicoLabels";
import CopiarSeccionesDialog from "../secciones/CopiarSeccionesDialog";
import TransicionResultado from "./TransicionResultado";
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

function TransicionWorkspace({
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

/**
 * Asistente de transición de periodo escolar (`/gedure/academico/periodos/:id/transicion`).
 */
export default function TransicionPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [openCopy, setOpenCopy] = useState(false);
  const [resultado, setResultado] = useState(null);

  const origenId = Number(id);
  const validOrigen = Number.isInteger(origenId) && origenId > 0;

  const can = useCanAccess();
  const canCopySecciones = can({ permission: "academico.seccion.create" });

  const { data: periodos = [], isLoading: loadingPeriodos, isError: errorPeriodos, refetch: refetchPeriodos } =
    useGetPeriodosQuery();

  const periodoOrigen = periodos.find((p) => p.id === origenId) ?? null;
  const destinosDisponibles = periodos.filter((p) => p.id !== origenId && p.estado !== "cerrado");

  const paramDestino = Number.parseInt(searchParams.get("destino") ?? "", 10) || null;
  const defaultDestinoId =
    destinosDisponibles.find((p) => p.estado === "borrador")?.id ?? destinosDisponibles[0]?.id ?? null;
  const destinoId = destinosDisponibles.some((p) => p.id === paramDestino) ? paramDestino : defaultDestinoId;
  const periodoDestino = destinosDisponibles.find((p) => p.id === destinoId) ?? null;

  const lapsosSinCerrar = (periodoOrigen?.lapsos ?? []).filter((l) => l.estado !== "cerrado");
  const lapsosIncompletos = Boolean(
    periodoOrigen && ((periodoOrigen.lapsos?.length ?? 0) < 3 || lapsosSinCerrar.length > 0),
  );

  useTitleHook(periodoOrigen ? `Transición · ${periodoOrigen.nombre}` : "Transición de periodo");

  const {
    data: preview,
    isLoading: loadingPreview,
    isError: errorPreview,
    refetch: refetchPreview,
  } = useGetTransicionPeriodoQuery(
    { periodoOrigenId: origenId, periodoDestinoId: destinoId },
    { skip: !validOrigen || !periodoOrigen || !destinoId },
  );

  const handleDestinoChange = (nextId) => {
    const next = new URLSearchParams(searchParams);
    next.set("destino", String(nextId));
    setSearchParams(next, { replace: true });
    setResultado(null);
  };

  return (
    <Box>
      <Button
        component={RouterLink}
        to="/gedure/academico"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        size="small"
        sx={{ mb: 2, px: 0 }}
      >
        Volver a periodos y lapsos
      </Button>

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{ alignItems: { md: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Académico</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15 }}>
            Transición de periodo {periodoOrigen ? `· ${periodoOrigen.nombre}` : ""}
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Promueve estudiantes al grado siguiente, elige mención para 6.º grado de Primaria, registra materias pendientes y marca egresos.
          </Typography>
        </Box>

        {periodoOrigen && periodoDestino && canCopySecciones && !resultado && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<ContentCopyOutlinedIcon />}
            onClick={() => setOpenCopy(true)}
            sx={{ alignSelf: { xs: "flex-start", md: "flex-end" }, flexShrink: 0 }}
          >
            Copiar secciones
          </Button>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {loadingPeriodos ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={56} />
          <Skeleton variant="rounded" height={240} />
        </Stack>
      ) : errorPeriodos ? (
        <LoadError title="No se pudieron cargar los periodos escolares" onRetry={refetchPeriodos} />
      ) : !validOrigen || !periodoOrigen ? (
        <EmptyState
          icon={SwapHorizOutlinedIcon}
          title="Periodo de origen no encontrado"
          text="El periodo escolar seleccionado no existe."
        />
      ) : destinosDisponibles.length === 0 ? (
        <EmptyState
          icon={SwapHorizOutlinedIcon}
          title="Crea primero el periodo siguiente"
          text="Para ejecutar la transición necesitas un periodo escolar destino en borrador o activo."
          action={
            <Button component={RouterLink} to="/gedure/academico" variant="contained" size="small">
              Ir a periodos y lapsos
            </Button>
          }
        />
      ) : (
        <Stack spacing={3}>
          {lapsosIncompletos && !resultado && (
            <Alert severity="warning">
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Debes cerrar los 3 lapsos de {periodoOrigen.nombre} antes de ejecutar la transición
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.25 }}>
                {lapsosSinCerrar.length > 0
                  ? `Todavía hay lapsos sin cerrar (${lapsosSinCerrar.map((l) => l.nombre).join(", ")}). `
                  : ""}
                Puedes ir copiando secciones o revisando la vista previa, pero ejecutar la transición permanecerá bloqueado para no retirar a los estudiantes de los lapsos pendientes.
              </Typography>
            </Alert>
          )}

          <FormControl size="small" sx={{ maxWidth: 320 }}>
            <InputLabel id="transicion-periodo-destino">Periodo destino</InputLabel>
            <Select
              labelId="transicion-periodo-destino"
              label="Periodo destino"
              value={destinoId ? String(destinoId) : ""}
              onChange={(e) => handleDestinoChange(Number(e.target.value))}
            >
              {destinosDisponibles.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>
                  {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {resultado ? (
            <TransicionResultado
              resultado={resultado}
              periodoOrigen={periodoOrigen}
              periodoDestino={periodoDestino}
              onReset={() => setResultado(null)}
            />
          ) : loadingPreview ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={88} />
              <Skeleton variant="rounded" height={240} />
            </Stack>
          ) : errorPreview || !preview ? (
            <LoadError title="No se pudo calcular la previsualización de transición" onRetry={refetchPreview} />
          ) : (
            <TransicionWorkspace
              key={`${origenId}-${destinoId}-${preview.secciones_destino?.length ?? 0}-${preview.resumen?.total_activas ?? 0}`}
              preview={preview}
              periodoOrigen={periodoOrigen}
              periodoDestino={periodoDestino}
              lapsosIncompletos={lapsosIncompletos}
              canCopySecciones={canCopySecciones}
              onOpenCopy={() => setOpenCopy(true)}
              onExecuted={setResultado}
            />
          )}
        </Stack>
      )}

      {periodoOrigen && periodoDestino && canCopySecciones && (
        <CopiarSeccionesDialog
          open={openCopy}
          periodoDestino={periodoDestino}
          periodos={periodos}
          defaultOrigenId={periodoOrigen.id}
          onClose={() => setOpenCopy(false)}
        />
      )}
    </Box>
  );
}
