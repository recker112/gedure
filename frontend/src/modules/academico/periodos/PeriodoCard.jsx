/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { formatDate, formatDateRange } from "../../../components/utils/dates";

/**
 * Module
 */
import { ESTADO_PERIODO_META } from "../academicoLabels";
import {
  useActivarPeriodoMutation,
  useCerrarPeriodoMutation,
  useDeletePeriodoMutation,
} from "../academicoApi";
import LapsoRow from "./LapsoRow";

/**
 * Tarjeta editorial de un periodo escolar con sus 3 lapsos y acciones de ciclo
 * de vida (`activar`, `cerrar`, `editar`, `eliminar`).
 */
export default function PeriodoCard({
  periodo,
  hayOtroActivo,
  highlighted = false,
  collapsible = false,
  defaultExpanded = true,
  canUpdate,
  canDestroy,
  canAbrirLapso,
  canCerrarLapso,
  onEditPeriodo,
  onEditLapso,
}) {
  const [confirmAction, setConfirmAction] = useState(null);
  const [expanded, setExpanded] = useState(defaultExpanded);

  const [activarPeriodo, { isLoading: activando }] = useActivarPeriodoMutation();
  const [cerrarPeriodo, { isLoading: cerrando }] = useCerrarPeriodoMutation();
  const [deletePeriodo, { isLoading: eliminando }] = useDeletePeriodoMutation();

  const meta = ESTADO_PERIODO_META[periodo.estado] ?? { label: periodo.estado, color: "default" };
  const lapsos = periodo.lapsos ?? [];
  const hayLapsoActivo = lapsos.some((l) => l.estado === "activo");
  const todosLapsosCerrados = lapsos.length === 3 && lapsos.every((l) => l.estado === "cerrado");
  const tieneSecciones = (periodo.secciones_count ?? 0) > 0;
  const inscripcionesActivas = periodo.inscripciones_activas_count ?? periodo.inscripciones_count ?? 0;
  const sinPendientesTransicion = (periodo.inscripciones_count ?? 0) > 0 && inscripcionesActivas === 0;
  const busy = activando || cerrando || eliminando;

  const puedeActivarLapso = (lapso) => {
    if (periodo.estado !== "activo" || lapso.estado !== "pendiente" || hayLapsoActivo) return false;
    if (lapso.numero === 1) return true;
    const anterior = lapsos.find((l) => l.numero === lapso.numero - 1);
    return anterior?.estado === "cerrado";
  };

  const handleConfirm = async () => {
    if (confirmAction === "activar") {
      const res = await activarPeriodo(periodo.id);
      if (!res.error) setConfirmAction(null);
    } else if (confirmAction === "cerrar") {
      const res = await cerrarPeriodo(periodo.id);
      if (!res.error) setConfirmAction(null);
    } else if (confirmAction === "eliminar") {
      const res = await deletePeriodo(periodo.id);
      if (!res.error) setConfirmAction(null);
    }
  };

  return (
    <Box
      sx={{
        border: 1,
        borderColor: highlighted ? "primary.main" : "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          p: 2.5,
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { md: "center" },
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
              {periodo.nombre}
            </Typography>
            <Chip label={meta.label} color={meta.color} size="small" />
          </Stack>
          <Typography variant="body2" color="textSecondary">
            {formatDateRange(periodo.fecha_inicio, periodo.fecha_fin)} ·{" "}
            {periodo.secciones_count === 1 ? "1 sección" : `${periodo.secciones_count ?? 0} secciones`} ·{" "}
            {periodo.inscripciones_count === 1 ? "1 inscripción" : `${periodo.inscripciones_count ?? 0} inscripciones`}
            {periodo.cerrado_at ? ` · Cerrado el ${formatDate(periodo.cerrado_at)}` : ""}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
          {canUpdate && periodo.estado !== "borrador" && (
            <Tooltip
              title={
                (periodo.inscripciones_count ?? 0) === 0
                  ? "Inscribe al menos un estudiante en este periodo para ejecutar la transición"
                  : sinPendientesTransicion
                    ? "Todos los estudiantes de este periodo ya fueron transicionados"
                    : !todosLapsosCerrados
                      ? "Cierra los 3 lapsos de este periodo antes de ejecutar la transición"
                      : ""
              }
            >
              <span>
                <Button
                  component={RouterLink}
                  to={`/gedure/academico/periodos/${periodo.id}/transicion`}
                  size="small"
                  variant="outlined"
                  startIcon={<SwapHorizOutlinedIcon />}
                  disabled={busy || inscripcionesActivas === 0 || !todosLapsosCerrados}
                >
                  {sinPendientesTransicion ? "Transicionado" : "Transición"}
                </Button>
              </span>
            </Tooltip>
          )}

          {periodo.estado === "borrador" && canUpdate && (
            <Tooltip title={hayOtroActivo ? "Cierra el periodo activo antes de activar este" : ""}>
              <span>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<PlayArrowOutlinedIcon />}
                  disabled={hayOtroActivo || busy}
                  onClick={() => setConfirmAction("activar")}
                >
                  Activar periodo
                </Button>
              </span>
            </Tooltip>
          )}

          {periodo.estado === "activo" && canUpdate && (
            <Tooltip title={!todosLapsosCerrados ? "Cierra los 3 lapsos antes de cerrar el periodo" : ""}>
              <span>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<CheckCircleOutlinedIcon />}
                  disabled={!todosLapsosCerrados || busy}
                  onClick={() => setConfirmAction("cerrar")}
                >
                  Cerrar periodo
                </Button>
              </span>
            </Tooltip>
          )}

          {periodo.estado !== "cerrado" && canUpdate && (
            <Tooltip title={`Editar periodo ${periodo.nombre}`}>
              <IconButton
                size="small"
                aria-label={`Editar periodo ${periodo.nombre}`}
                onClick={() => onEditPeriodo(periodo)}
                disabled={busy}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {periodo.estado === "borrador" && canDestroy && (
            <Tooltip title={tieneSecciones ? "No se puede eliminar un periodo que ya tiene secciones" : `Eliminar periodo ${periodo.nombre}`}>
              <span>
                <IconButton
                  size="small"
                  color="error"
                  aria-label={`Eliminar periodo ${periodo.nombre}`}
                  onClick={() => setConfirmAction("eliminar")}
                  disabled={tieneSecciones || busy}
                >
                  <DeleteOutlineOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          )}

          {collapsible && lapsos.length > 0 && (
            <Tooltip title={expanded ? "Ocultar lapsos" : "Ver lapsos"}>
              <IconButton
                size="small"
                aria-expanded={expanded}
                aria-label={`${expanded ? "Ocultar" : "Ver"} lapsos de ${periodo.nombre}`}
                onClick={() => setExpanded((prev) => !prev)}
                sx={{
                  transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 180ms ease",
                }}
              >
                <ExpandMoreIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>

      {collapsible ? (
        <Collapse in={expanded} unmountOnExit>
          {lapsos.map((lapso) => (
            <LapsoRow
              key={lapso.id}
              lapso={lapso}
              periodoActivo={periodo.estado === "activo"}
              puedeActivarse={puedeActivarLapso(lapso)}
              canEdit={canUpdate}
              canAbrir={canAbrirLapso}
              canCerrar={canCerrarLapso}
              onEdit={(target) => onEditLapso(target, periodo)}
            />
          ))}
        </Collapse>
      ) : (
        lapsos.map((lapso) => (
          <LapsoRow
            key={lapso.id}
            lapso={lapso}
            periodoActivo={periodo.estado === "activo"}
            puedeActivarse={puedeActivarLapso(lapso)}
            canEdit={canUpdate}
            canAbrir={canAbrirLapso}
            canCerrar={canCerrarLapso}
            onEdit={(target) => onEditLapso(target, periodo)}
          />
        ))
      )}

      <ConfirmDialog
        open={confirmAction === "activar"}
        title={`Activar periodo ${periodo.nombre}`}
        text="Este periodo pasará a ser el periodo escolar activo del plantel."
        confirmLabel="Activar periodo"
        loading={activando}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === "cerrar"}
        title={`Cerrar periodo ${periodo.nombre}`}
        text="Esta acción no se puede deshacer. El periodo quedará solo en lectura para consulta histórica."
        confirmLabel="Cerrar periodo"
        color="error"
        loading={cerrando}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === "eliminar"}
        title={`Eliminar periodo ${periodo.nombre}`}
        text="Se eliminará el borrador junto con sus 3 lapsos. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        color="error"
        loading={eliminando}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />
    </Box>
  );
}
