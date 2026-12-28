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
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetPeriodosQuery, useGetTransicionPeriodoQuery } from "../academicoApi";
import { ESTADO_PERIODO_META } from "../academicoLabels";
import CopiarSeccionesDialog from "../secciones/CopiarSeccionesDialog";
import TransicionResultado from "./TransicionResultado";
import TransicionWorkspace from "./TransicionWorkspace";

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
          onClose={() => setOpenCopy(false)}
          onCopied={() => refetchPreview()}
        />
      )}
    </Box>
  );
}
