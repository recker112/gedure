import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { selectLastAcademicEvent } from "../../../store/reducers/realtime/realtimeReducer";
import { baseApi } from "../../../store/services/baseApi";
import { ESCALA_EVALUACION_META, ESTADO_LAPSO_META } from "../../academico/academicoLabels";
import { useGetPanelNotasQuery, useGetPlanillaLapsoQuery } from "../notasApi";
import { estadoCargaBanner } from "../notasLabels";
import CorregirNotaDialog from "./CorregirNotaDialog";
import CuadernoTab from "../cuaderno/CuadernoTab";
import HistorialNotasDrawer from "./HistorialNotasDrawer";
import PlanillaNumericaTable from "./PlanillaNumericaTable";
import PlanillaPrimariaList from "./PlanillaPrimariaList";

function draftSignature(planilla) {
  if (!planilla) return "";
  return (planilla.estudiantes ?? [])
    .map((f) => `${f.inscripcion_id}:${f.nota?.id ?? ""}:${f.nota?.updated_at ?? ""}:${f.nota?.nota_numerica ?? ""}:${f.nota?.nota_literal ?? ""}`)
    .join("|");
}

/**
 * Planilla de carga de notas (`/gedure/notas/secciones/:seccionId/materias/:materiaId`).
 * Adapta la captura a Media Técnica (1–20) o Primaria (literal A–E + descripción),
 * permite cambiar de lapso, ver el historial y corregir post-cierre con motivo.
 */
export default function PlanillaCargaPage() {
  const { seccionId: rawSeccionId, materiaId: rawMateriaId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [corregirFila, setCorregirFila] = useState(null);
  const [historialOpen, setHistorialOpen] = useState(false);
  const [dismissedEventAt, setDismissedEventAt] = useState(() => Date.now());
  const dispatch = useDispatch();
  const lastAcademicEvent = useSelector(selectLastAcademicEvent);

  const seccionId = Number(rawSeccionId);
  const materiaId = Number(rawMateriaId);
  const rawLapso = Number(searchParams.get("lapso"));
  const lapsoParam = Number.isInteger(rawLapso) && rawLapso > 0 ? rawLapso : null;
  const validParams = Number.isInteger(seccionId) && seccionId > 0 && Number.isInteger(materiaId) && materiaId > 0;

  const { data: panel } = useGetPanelNotasQuery(undefined, { skip: !validParams });
  const lapsoId = lapsoParam ?? panel?.lapso_seleccionado?.id ?? null;

  const { data: planilla, isLoading, isFetching, isError, error, refetch } = useGetPlanillaLapsoQuery(
    { seccionId, materiaId, lapsoId },
    { skip: !validParams || !lapsoId },
  );

  const periodoIdPlanilla = planilla?.periodo_escolar?.id;
  const { data: panelPeriodo } = useGetPanelNotasQuery(
    { periodo_escolar_id: periodoIdPlanilla },
    { skip: !periodoIdPlanilla || panel?.periodo?.id === periodoIdPlanilla },
  );

  const lapsos =
    (panel?.periodo?.id === periodoIdPlanilla
      ? panel?.periodo?.lapsos
      : panelPeriodo?.periodo?.lapsos) ?? [];

  const title = planilla
    ? `${planilla.materia.nombre} · ${planilla.seccion.grado} ${planilla.seccion.letra}`
    : "Planilla de notas";
  useTitleHook(title);

  const handleLapsoChange = (e) => {
    const next = new URLSearchParams(searchParams);
    next.set("lapso", String(e.target.value));
    setSearchParams(next, { replace: true });
  };

  const esNumerica = planilla?.seccion?.escala === "numerica";
  const tab = esNumerica && searchParams.get("tab") === "cuaderno" ? "cuaderno" : "notas";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "notas") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const waitingLapso = validParams && !lapsoId && !panel;
  const forbidden = isError && error?.status === 403;
  const notFound = !validParams || (isError && error?.status === 404);
  const escalaMeta = planilla ? (ESCALA_EVALUACION_META[planilla.seccion.escala] ?? { label: planilla.seccion.escala }) : null;
  const banner = planilla ? estadoCargaBanner(planilla.periodo_escolar, planilla.lapso) : null;
  const academicChanged = Boolean(
    planilla &&
      lastAcademicEvent &&
      lastAcademicEvent.at > dismissedEventAt &&
      (Number(lastAcademicEvent.periodo_id) === Number(planilla.periodo_escolar?.id) ||
        (lastAcademicEvent.lapso_id && Number(lastAcademicEvent.lapso_id) === Number(planilla.lapso?.id))),
  );

  const handleRefreshAcademic = () => {
    setDismissedEventAt(lastAcademicEvent?.at ?? Date.now());
    refetch();
    if (planilla?.lapso?.id) {
      dispatch(
        baseApi.util.invalidateTags([
          { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${planilla.lapso.id}` },
        ]),
      );
    }
  };

  return (
    <Box>
      <Button
        component={RouterLink}
        to="/gedure/notas"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        size="small"
        sx={{ mb: 2, px: 0 }}
      >
        Volver a carga de notas
      </Button>

      {(waitingLapso || isLoading) && (
        <Stack spacing={2}>
          <Skeleton width={280} height={36} />
          <Skeleton width={220} height={24} />
          <Skeleton variant="rounded" height={280} />
        </Stack>
      )}

      {!waitingLapso && !isLoading && forbidden && (
        <EmptyState
          icon={LockOutlinedIcon}
          title="No tienes acceso a esta planilla"
          text="Solo puedes consultar o cargar notas en las materias donde estás asignado o en tu sección guiada."
        />
      )}

      {!waitingLapso && !isLoading && !forbidden && notFound && (
        <EmptyState
          icon={GradingOutlinedIcon}
          title="No se encontró la planilla"
          text="Verifica la sección, la materia o el lapso seleccionado."
        />
      )}

      {!waitingLapso && !isLoading && !forbidden && !notFound && (isError || !planilla) && (
        <LoadError title="No se pudo cargar la planilla de notas" onRetry={refetch} />
      )}

      {!waitingLapso && !isLoading && planilla && (
        <Stack spacing={2.5} sx={{ opacity: isFetching ? 0.8 : 1, transition: "opacity 150ms ease" }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{ alignItems: { md: "flex-start" }, justifyContent: "space-between" }}
          >
            <Box>
              <SectionLabel sx={{ mb: 0.5 }}>
                {planilla.seccion.grado} {planilla.seccion.letra} · {planilla.seccion.plan}
              </SectionLabel>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15 }}>
                {planilla.materia.nombre}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mt: 1, rowGap: 0.75 }}>
                <Chip label={planilla.periodo_escolar.nombre} size="small" variant="outlined" />
                {escalaMeta && <Chip label={escalaMeta.label} size="small" variant="outlined" />}
                <Chip
                  label={`${planilla.total_cargadas}/${planilla.total_estudiantes} cargadas`}
                  size="small"
                  color={
                    planilla.total_estudiantes > 0 && planilla.total_cargadas >= planilla.total_estudiantes
                      ? "success"
                      : "default"
                  }
                />
                <Chip
                  label={planilla.puede_editar ? "Carga abierta" : "Solo lectura"}
                  size="small"
                  color={planilla.puede_editar ? "success" : "default"}
                  variant="outlined"
                />
              </Stack>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              {lapsos.length > 0 && (
                <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 190 } }}>
                  <InputLabel id="planilla-lapso-label">Lapso</InputLabel>
                  <Select
                    labelId="planilla-lapso-label"
                    label="Lapso"
                    value={planilla.lapso.id}
                    onChange={handleLapsoChange}
                  >
                    {lapsos.map((l) => {
                      const meta = ESTADO_LAPSO_META[l.estado] ?? { label: l.estado };
                      return (
                        <MenuItem key={l.id} value={l.id}>
                          {l.nombre} ({meta.label})
                        </MenuItem>
                      );
                    })}
                  </Select>
                </FormControl>
              )}

              <Button
                variant="outlined"
                size="small"
                startIcon={<HistoryOutlinedIcon />}
                onClick={() => setHistorialOpen(true)}
              >
                Historial
              </Button>
            </Stack>
          </Stack>

          {academicChanged && (
            <Alert
              severity="info"
              action={
                <Button color="inherit" size="small" onClick={handleRefreshAcademic}>
                  Actualizar estado
                </Button>
              }
            >
              El estado de carga de este periodo o lapso cambió. Tus cambios sin guardar se conservan; actualiza cuando quieras ver el estado más reciente.
            </Alert>
          )}

          {esNumerica && (
            <Tabs
              value={tab}
              onChange={handleTabChange}
              sx={{ borderBottom: 1, borderColor: "divider" }}
            >
              <Tab label="Notas del lapso" value="notas" />
              <Tab
                label={planilla.tiene_cuaderno ? "Cuaderno de evaluaciones · Activo" : "Cuaderno de evaluaciones"}
                value="cuaderno"
              />
            </Tabs>
          )}

          {tab === "cuaderno" && esNumerica ? (
            <CuadernoTab
              seccionId={seccionId}
              materiaId={materiaId}
              lapsoId={planilla.lapso.id}
            />
          ) : (
            <>
              {!planilla.puede_editar && banner && (
                <Alert severity={banner.severity}>
                  {banner.text}
                  {planilla.puede_corregir
                    ? " Puedes usar el botón Corregir en cada estudiante indicando un motivo."
                    : ""}
                </Alert>
              )}

              {planilla.estudiantes.length === 0 ? (
                <EmptyState
                  icon={GradingOutlinedIcon}
                  title="Sin estudiantes inscritos"
                  text="Esta sección no tiene estudiantes activos inscritos para cargar notas."
                />
              ) : planilla.seccion.escala === "numerica" ? (
                <PlanillaNumericaTable
                  key={`num-${seccionId}-${materiaId}-${planilla.lapso.id}-${draftSignature(planilla)}`}
                  seccionId={seccionId}
                  materiaId={materiaId}
                  lapsoId={planilla.lapso.id}
                  estudiantes={planilla.estudiantes}
                  puedeEditar={planilla.puede_editar}
                  puedeCorregir={planilla.puede_corregir}
                  onCorregir={setCorregirFila}
                />
              ) : (
                <PlanillaPrimariaList
                  key={`prim-${seccionId}-${materiaId}-${planilla.lapso.id}-${draftSignature(planilla)}`}
                  seccionId={seccionId}
                  materiaId={materiaId}
                  lapsoId={planilla.lapso.id}
                  estudiantes={planilla.estudiantes}
                  puedeEditar={planilla.puede_editar}
                  puedeCorregir={planilla.puede_corregir}
                  onCorregir={setCorregirFila}
                />
              )}
            </>
          )}

          <CorregirNotaDialog
            open={Boolean(corregirFila)}
            fila={corregirFila}
            escala={planilla.seccion.escala}
            seccionId={seccionId}
            materiaId={materiaId}
            lapsoId={planilla.lapso.id}
            onClose={() => setCorregirFila(null)}
          />

          <HistorialNotasDrawer
            open={historialOpen}
            onClose={() => setHistorialOpen(false)}
            seccionId={seccionId}
            materiaId={materiaId}
            lapsoId={planilla.lapso.id}
            titulo={`Historial · ${planilla.materia.nombre}`}
          />
        </Stack>
      )}
    </Box>
  );
}
