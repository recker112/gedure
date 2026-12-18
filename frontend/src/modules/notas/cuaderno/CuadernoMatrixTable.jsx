import { useState } from "react";
import {
  Alert,
  Box,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { formatDate } from "../../../components/utils/dates";
import SaveBar from "../../usuarios/components/SaveBar";
import { useSaveCalificacionesParcialesMutation } from "../notasApi";
import {
  NOTA_MAXIMA,
  NOTA_MINIMA,
  NOTA_MINIMA_APROBATORIA,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";

const cellKey = (inscripcionId, evalId) => `${inscripcionId}:${evalId}`;

function buildSavedCells(estudiantes, evaluaciones) {
  const map = {};
  for (const est of estudiantes) {
    for (const ev of evaluaciones) {
      const cell = est.calificaciones?.[ev.id] ?? est.calificaciones?.[String(ev.id)];
      map[cellKey(est.inscripcion_id, ev.id)] =
        cell?.nota_numerica != null ? String(cell.nota_numerica) : "";
    }
  }
  return map;
}

function parseParcial(raw) {
  const trimmed = String(raw ?? "").trim().replace(",", ".");
  if (trimmed === "") return { empty: true, valid: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return { empty: false, valid: false, value: null };
  const n = Number(trimmed);
  const valid = Number.isFinite(n) && n >= 0 && n <= NOTA_MAXIMA;
  return { empty: false, valid, value: valid ? n : null };
}

function computeRowSummary(est, evaluaciones, sourceMap, porcentajeTotal) {
  let acumulado = 0;
  let faltantes = 0;
  let hasInvalid = false;

  for (const ev of evaluaciones) {
    const parsed = parseParcial(sourceMap[cellKey(est.inscripcion_id, ev.id)]);
    if (!parsed.valid) {
      hasInvalid = true;
    } else if (parsed.value !== null) {
      acumulado += parsed.value * (ev.porcentaje / 100);
    } else {
      faltantes += 1;
    }
  }

  const roundedAcum = Math.round(acumulado * 100) / 100;
  let proyectada = null;
  if (!hasInvalid && porcentajeTotal === 100 && faltantes === 0 && evaluaciones.length > 0) {
    proyectada = Math.min(NOTA_MAXIMA, Math.max(NOTA_MINIMA, Math.floor(acumulado + 0.5)));
  }

  return { acumulado: roundedAcum, faltantes, proyectada };
}

/**
 * Matriz editable de calificaciones parciales (`0–20`) con acumulado ponderado
 * y proyección en vivo hacia la definitiva oficial (`1–20`).
 */
export default function CuadernoMatrixTable({
  seccionId,
  materiaId,
  lapsoId,
  evaluaciones,
  estudiantes,
  porcentajeTotal,
  puedeEditar,
  onEditEval,
  onDeleteEval,
  onDirtyChange,
}) {
  const savedCells = buildSavedCells(estudiantes, evaluaciones);
  const [draft, setDraft] = useState(() => savedCells);
  const [savingBatch, setSavingBatch] = useState(false);
  const [saveParciales] = useSaveCalificacionesParcialesMutation();

  const changedEntries = [];
  for (const est of estudiantes) {
    for (const ev of evaluaciones) {
      const k = cellKey(est.inscripcion_id, ev.id);
      const curr = draft[k] ?? "";
      const prev = savedCells[k] ?? "";
      if (curr !== prev) {
        changedEntries.push({
          inscripcion_id: est.inscripcion_id,
          evaluacion_id: ev.id,
          parsed: parseParcial(curr),
        });
      }
    }
  }

  const invalidCount = changedEntries.filter((c) => !c.parsed.valid).length;
  const dirty = puedeEditar && changedEntries.length > 0;

  const updateCell = (inscripcionId, evalId, value) => {
    const nextDraft = { ...draft, [cellKey(inscripcionId, evalId)]: value };
    setDraft(nextDraft);
    if (onDirtyChange) {
      const stillDirty = Object.keys(savedCells).some((k) => (nextDraft[k] ?? "") !== (savedCells[k] ?? ""));
      onDirtyChange(stillDirty);
    }
  };

  const handleDiscard = () => {
    setDraft(savedCells);
    onDirtyChange?.(false);
  };

  const handleSave = async () => {
    if (invalidCount > 0 || changedEntries.length === 0) return;

    const byEval = new Map();
    for (const item of changedEntries) {
      if (!byEval.has(item.evaluacion_id)) byEval.set(item.evaluacion_id, []);
      byEval.get(item.evaluacion_id).push({
        inscripcion_id: item.inscripcion_id,
        nota_numerica: item.parsed.value,
      });
    }

    const evalIds = Array.from(byEval.keys());
    setSavingBatch(true);
    let failed = false;
    try {
      for (let i = 0; i < evalIds.length; i += 1) {
        const evaluacionId = evalIds[i];
        const res = await saveParciales({
          evaluacionId,
          seccionId,
          materiaId,
          lapsoId,
          calificaciones: byEval.get(evaluacionId),
          silent: i < evalIds.length - 1,
        });
        if (res.error) {
          failed = true;
          break;
        }
      }
    } finally {
      setSavingBatch(false);
    }

    if (!failed) {
      onDirtyChange?.(false);
    }
  };

  return (
    <Stack spacing={2}>
      {dirty && invalidCount > 0 && (
        <Alert severity="error">
          Hay {invalidCount} {invalidCount === 1 ? "celda inválida" : "celdas inválidas"}. Ingresa valores entre 0 y 20 (hasta 2 decimales) o déjala vacía.
        </Alert>
      )}

      <TableContainer
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
          overflowX: "auto",
        }}
      >
        <Table size="small" aria-label="Cuaderno de evaluaciones parciales">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 48 }}>#</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Estudiante</TableCell>
              {evaluaciones.map((ev) => (
                <TableCell key={ev.id} align="center" sx={{ minWidth: 132, verticalAlign: "top" }}>
                  <Stack spacing={0.25} sx={{ alignItems: "center" }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                      {ev.titulo}
                    </Typography>
                    <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                      {ev.porcentaje}%
                    </Typography>
                    {ev.fecha && (
                      <Typography variant="caption" color="textSecondary" sx={{ fontSize: 11 }}>
                        {formatDate(ev.fecha)}
                      </Typography>
                    )}
                    {puedeEditar && (
                      <Stack direction="row" spacing={0.25} sx={{ pt: 0.25 }}>
                        <Tooltip title="Editar evaluación">
                          <IconButton
                            size="small"
                            aria-label={`Editar evaluación ${ev.titulo}`}
                            onClick={() => onEditEval(ev)}
                          >
                            <EditOutlinedIcon sx={{ fontSize: 15 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar evaluación">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Eliminar evaluación ${ev.titulo}`}
                            onClick={() => onDeleteEval(ev)}
                          >
                            <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    )}
                  </Stack>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ width: 96 }}>Acum.</TableCell>
              <TableCell align="center" sx={{ width: 104 }}>Proyectada</TableCell>
              <TableCell align="center" sx={{ width: 92 }}>Oficial</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {estudiantes.map((est, idx) => {
              const source = puedeEditar ? draft : savedCells;
              const summary = computeRowSummary(est, evaluaciones, source, porcentajeTotal);
              const nombre = formatNombreEstudiante(est.estudiante);

              return (
                <TableRow key={est.inscripcion_id} hover>
                  <TableCell sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                    {est.numero_lista ?? idx + 1}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                      {formatCedula(est.estudiante)}
                    </Typography>
                  </TableCell>
                  {evaluaciones.map((ev) => {
                    const k = cellKey(est.inscripcion_id, ev.id);
                    const rawVal = source[k] ?? "";
                    const parsed = parseParcial(rawVal);
                    const hasErr = puedeEditar && rawVal !== (savedCells[k] ?? "") && !parsed.valid;

                    return (
                      <TableCell key={ev.id} align="center">
                        {puedeEditar ? (
                          <TextField
                            size="small"
                            value={rawVal}
                            disabled={savingBatch}
                            error={hasErr}
                            placeholder="—"
                            onChange={(e) => updateCell(est.inscripcion_id, ev.id, e.target.value)}
                            slotProps={{
                              htmlInput: {
                                inputMode: "decimal",
                                "aria-label": `${ev.titulo} de ${nombre}`,
                                style: { textAlign: "center" },
                              },
                            }}
                            sx={{ width: 82 }}
                          />
                        ) : (
                          <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {rawVal !== "" ? rawVal : "—"}
                          </Typography>
                        )}
                      </TableCell>
                    );
                  })}
                  <TableCell align="center" sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {summary.acumulado.toFixed(2)}
                  </TableCell>
                  <TableCell align="center">
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        fontVariantNumeric: "tabular-nums",
                        color:
                          summary.proyectada === null
                            ? "text.secondary"
                            : summary.proyectada >= NOTA_MINIMA_APROBATORIA
                              ? "success.main"
                              : "error.main",
                      }}
                    >
                      {summary.proyectada !== null ? String(summary.proyectada).padStart(2, "0") : "—"}
                    </Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ fontVariantNumeric: "tabular-nums", color: "text.secondary" }}>
                    {est.nota_lapso_actual != null
                      ? String(est.nota_lapso_actual).padStart(2, "0")
                      : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {dirty && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.25, overflow: "hidden" }}>
          <SaveBar
            dirty={dirty}
            saving={savingBatch || invalidCount > 0}
            onDiscard={handleDiscard}
            onSave={handleSave}
          />
        </Box>
      )}
    </Stack>
  );
}
