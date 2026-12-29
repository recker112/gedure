import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import {
  useDeleteEvaluacionParcialMutation,
  useGetCuadernoLapsoQuery,
} from "../notasApi";
import CuadernoMatrixTable from "./CuadernoMatrixTable";
import EvaluacionParcialDialog from "./EvaluacionParcialDialog";
import VolcarCuadernoDialog from "./VolcarCuadernoDialog";

function cuadernoSignature(cuaderno) {
  if (!cuaderno) return "";
  const evalSig = (cuaderno.evaluaciones ?? [])
    .map((e) => `${e.id}:${e.titulo}:${e.porcentaje}:${e.fecha ?? ""}`)
    .join(",");
  const estSig = (cuaderno.estudiantes ?? [])
    .map((est) => {
      const cells = Object.entries(est.calificaciones ?? {})
        .map(([k, v]) => `${k}=${v?.nota_numerica ?? ""}`)
        .join(";");
      return `${est.inscripcion_id}:${est.nota_lapso_actual ?? ""}:${cells}`;
    })
    .join("|");
  return `${evalSig}#${estSig}`;
}

/**
 * Pestaña «Cuaderno de evaluaciones» (opcional, solo Media Técnica):
 * gestiona evaluaciones parciales ponderadas (suma ≤ 100 %), carga de
 * calificaciones parciales y volcado en un clic hacia la planilla del lapso.
 */
export default function CuadernoTab({ seccionId, materiaId, lapsoId }) {
  const [evalDialog, setEvalDialog] = useState({ open: false, evaluacion: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [volcarOpen, setVolcarOpen] = useState(false);
  const [hasUnsavedCells, setHasUnsavedCells] = useState(false);

  const { data: cuaderno, isLoading, isError, refetch } = useGetCuadernoLapsoQuery({
    seccionId,
    materiaId,
    lapsoId,
  });

  const [deleteEval, { isLoading: deleting }] = useDeleteEvaluacionParcialMutation();

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteEval({
      id: deleteTarget.id,
      seccionId,
      materiaId,
      lapsoId,
    });
    if (!res.error) setDeleteTarget(null);
  };

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={52} />
        <Skeleton variant="rounded" height={240} />
      </Stack>
    );
  }

  if (isError || !cuaderno) {
    return <LoadError title="No se pudo cargar el cuaderno de evaluaciones" onRetry={refetch} />;
  }

  const {
    porcentaje_total: porcentajeTotal,
    porcentaje_disponible: porcentajeDisponible,
    puede_editar: puedeEditar,
    puede_volcar: puedeVolcar,
    evaluaciones = [],
    estudiantes = [],
  } = cuaderno;

  const volcarDisabled = !puedeVolcar || hasUnsavedCells;
  const volcarTooltip = hasUnsavedCells
    ? "Guarda primero las calificaciones parciales antes de volcar"
    : porcentajeTotal !== 100
      ? `Completa el 100% de ponderación para poder volcar (actual: ${porcentajeTotal}%)`
      : !puedeVolcar
        ? "La carga de notas del lapso debe estar abierta para volcar definitivas"
        : "Calcula y copia las definitivas ponderadas a la planilla oficial del lapso";

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{ alignItems: { md: "center" }, justifyContent: "space-between" }}
      >
        <Box sx={{ flex: 1, maxWidth: { md: 420 } }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Ponderación del cuaderno: {porcentajeTotal}% / 100%
            </Typography>
            <Chip
              size="small"
              color={porcentajeTotal === 100 ? "success" : "default"}
              variant={porcentajeTotal === 100 ? "filled" : "outlined"}
              label={
                porcentajeTotal === 100
                  ? "Completo"
                  : `Disponible: ${porcentajeDisponible}%`
              }
            />
          </Stack>
          <LinearProgress
            variant="determinate"
            value={Math.min(100, porcentajeTotal)}
            color={porcentajeTotal === 100 ? "success" : "primary"}
            aria-label={`Ponderación asignada: ${porcentajeTotal} por ciento`}
            sx={{ height: 6, borderRadius: 1 }}
          />
        </Box>

        {puedeEditar && (
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddOutlinedIcon />}
              disabled={porcentajeDisponible <= 0}
              onClick={() => setEvalDialog({ open: true, evaluacion: null })}
            >
              Nueva evaluación
            </Button>

            <Tooltip title={volcarTooltip}>
              <span>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<PublishOutlinedIcon />}
                  disabled={volcarDisabled}
                  onClick={() => setVolcarOpen(true)}
                >
                  Volcar al lapso
                </Button>
              </span>
            </Tooltip>
          </Stack>
        )}
      </Stack>

      {!puedeEditar && (
        <Alert severity="info">
          Este lapso o periodo está cerrado. El cuaderno se muestra en modo solo lectura.
        </Alert>
      )}

      {evaluaciones.length === 0 ? (
        <EmptyState
          icon={MenuBookOutlinedIcon}
          title="Cuaderno sin evaluaciones parciales"
          text="El cuaderno es opcional: si lo deseas, registra tus evaluaciones parciales hasta sumar 100% para proyectar y volcar automáticamente la definitiva del lapso."
          action={
            puedeEditar ? (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddOutlinedIcon />}
                onClick={() => setEvalDialog({ open: true, evaluacion: null })}
              >
                Crear primera evaluación
              </Button>
            ) : undefined
          }
        />
      ) : estudiantes.length === 0 ? (
        <EmptyState
          icon={MenuBookOutlinedIcon}
          title="Sin estudiantes inscritos"
          text="Inscribe estudiantes en esta sección para registrar calificaciones parciales."
        />
      ) : (
        <CuadernoMatrixTable
          key={`cuaderno-${seccionId}-${materiaId}-${lapsoId}-${cuadernoSignature(cuaderno)}`}
          seccionId={seccionId}
          materiaId={materiaId}
          lapsoId={lapsoId}
          evaluaciones={evaluaciones}
          estudiantes={estudiantes}
          porcentajeTotal={porcentajeTotal}
          puedeEditar={puedeEditar}
          onEditEval={(ev) => setEvalDialog({ open: true, evaluacion: ev })}
          onDeleteEval={(ev) => setDeleteTarget(ev)}
          onDirtyChange={setHasUnsavedCells}
        />
      )}

      <EvaluacionParcialDialog
        open={evalDialog.open}
        evaluacion={evalDialog.evaluacion}
        porcentajeDisponible={porcentajeDisponible}
        seccionId={seccionId}
        materiaId={materiaId}
        lapsoId={lapsoId}
        onClose={() => setEvalDialog({ open: false, evaluacion: null })}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar evaluación parcial"
        text={
          deleteTarget
            ? `¿Seguro que deseas eliminar «${deleteTarget.titulo}» (${deleteTarget.porcentaje}%)? También se borrarán las calificaciones parciales cargadas en esa columna.`
            : ""
        }
        confirmLabel="Eliminar"
        color="error"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <VolcarCuadernoDialog
        open={volcarOpen}
        estudiantes={estudiantes}
        seccionId={seccionId}
        materiaId={materiaId}
        lapsoId={lapsoId}
        onClose={() => setVolcarOpen(false)}
      />
    </Stack>
  );
}
