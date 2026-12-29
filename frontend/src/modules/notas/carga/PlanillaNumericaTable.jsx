import { useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveBar from "../../../components/ui/SaveBar";
import { useSaveNotasLapsoMutation } from "../notasApi";
import {
  NOTA_MAXIMA,
  NOTA_MINIMA,
  NOTA_MINIMA_APROBATORIA,
  ORIGEN_NOTA_META,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";

function buildInitialDraft(estudiantes) {
  const map = {};
  for (const fila of estudiantes) {
    map[fila.inscripcion_id] =
      fila.nota?.nota_numerica != null ? String(fila.nota.nota_numerica) : "";
  }
  return map;
}

function parseGrade(raw) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") return { empty: true, valid: true, value: null };
  if (!/^\d+$/.test(trimmed)) return { empty: false, valid: false, value: null };
  const n = Number(trimmed);
  const valid = n >= NOTA_MINIMA && n <= NOTA_MAXIMA;
  return { empty: false, valid, value: valid ? n : null };
}

/**
 * Planilla numérica (1–20) para Media Técnica.
 * Soporta navegación rápida con Enter/Tab, resaltado de reprobadas (< 10)
 * y corrección post-cierre por fila cuando la carga está cerrada.
 */
export default function PlanillaNumericaTable({
  seccionId,
  materiaId,
  lapsoId,
  estudiantes,
  puedeEditar,
  puedeCorregir,
  onCorregir,
}) {
  const savedDraft = buildInitialDraft(estudiantes);
  const [draft, setDraft] = useState(() => savedDraft);
  const inputRefs = useRef([]);
  const [saveNotas, { isLoading: saving }] = useSaveNotasLapsoMutation();

  const changedRows = estudiantes.filter(
    (fila) => (draft[fila.inscripcion_id] ?? "") !== (savedDraft[fila.inscripcion_id] ?? ""),
  );

  const invalidRows = changedRows.filter((fila) => {
    const parsed = parseGrade(draft[fila.inscripcion_id]);
    return !parsed.valid || parsed.empty;
  });

  const dirty = puedeEditar && changedRows.length > 0;
  const showActionsCol = !puedeEditar && puedeCorregir;

  const handleKeyDown = (index, event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const nextInput = inputRefs.current[index + 1];
    if (nextInput) {
      nextInput.focus();
      nextInput.select?.();
    }
  };

  const handleSave = async () => {
    if (invalidRows.length > 0 || changedRows.length === 0) return;
    const notas = changedRows.map((fila) => ({
      inscripcion_id: fila.inscripcion_id,
      nota_numerica: parseGrade(draft[fila.inscripcion_id]).value,
    }));
    await saveNotas({ seccionId, materiaId, lapsoId, notas });
  };

  return (
    <Stack spacing={2}>
      {dirty && invalidRows.length > 0 && (
        <Alert severity="error">
          Hay {invalidRows.length} {invalidRows.length === 1 ? "calificación inválida" : "calificaciones inválidas"}.
          Ingresa números enteros entre {NOTA_MINIMA} y {NOTA_MAXIMA}.
        </Alert>
      )}

      <TableContainer
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Table size="small" aria-label="Planilla numérica de notas">
          <TableHead
            sx={{
              "& th": {
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
                whiteSpace: "nowrap",
              },
            }}
          >
            <TableRow>
              <TableCell sx={{ width: 56 }}>#</TableCell>
              <TableCell>Estudiante</TableCell>
              <TableCell sx={{ width: 150 }}>Nota (1–20)</TableCell>
              <TableCell sx={{ width: 130 }}>Estado</TableCell>
              <TableCell sx={{ width: 140 }}>Origen</TableCell>
              {showActionsCol && <TableCell align="right" sx={{ width: 120 }}>Acción</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {estudiantes.map((fila, idx) => {
              const rawVal = puedeEditar
                ? (draft[fila.inscripcion_id] ?? "")
                : (savedDraft[fila.inscripcion_id] ?? "");
              const parsed = parseGrade(rawVal);
              const isModified =
                puedeEditar && rawVal !== (savedDraft[fila.inscripcion_id] ?? "");
              const hasError = isModified && (!parsed.valid || parsed.empty);
              const aprobada =
                parsed.value !== null && parsed.value >= NOTA_MINIMA_APROBATORIA;
              const origenMeta = fila.nota?.origen
                ? (ORIGEN_NOTA_META[fila.nota.origen] ?? { label: fila.nota.origen, color: "default" })
                : null;
              const nombre = formatNombreEstudiante(fila.estudiante);

              return (
                <TableRow
                  key={fila.inscripcion_id}
                  hover
                  sx={
                    parsed.value !== null && !aprobada
                      ? { bgcolor: (theme) => alpha(theme.palette.error.main, 0.06) }
                      : undefined
                  }
                >
                  <TableCell sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                    {fila.numero_lista ?? idx + 1}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                      {formatCedula(fila.estudiante)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {puedeEditar ? (
                      <TextField
                        size="small"
                        value={rawVal}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            [fila.inscripcion_id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        error={hasError}
                        disabled={saving}
                        placeholder="—"
                        inputRef={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        slotProps={{
                          htmlInput: {
                            inputMode: "numeric",
                            "aria-label": `Nota de ${nombre}`,
                            maxLength: 2,
                            style: { textAlign: "center", fontWeight: 700 },
                          },
                        }}
                        sx={{ width: 88 }}
                      />
                    ) : (
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                          color:
                            parsed.value === null
                              ? "text.secondary"
                              : aprobada
                                ? "success.main"
                                : "error.main",
                        }}
                      >
                        {parsed.value !== null ? String(parsed.value).padStart(2, "0") : "—"}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {parsed.value === null ? (
                      <Chip label="Sin cargar" size="small" variant="outlined" />
                    ) : aprobada ? (
                      <Chip label="Aprobada" size="small" color="success" variant="outlined" />
                    ) : (
                      <Chip label="Reprobada" size="small" color="error" variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell>
                    {origenMeta ? (
                      <Chip label={origenMeta.label} size="small" color={origenMeta.color} variant="outlined" />
                    ) : (
                      <Typography variant="caption" color="textSecondary">
                        —
                      </Typography>
                    )}
                  </TableCell>
                  {showActionsCol && (
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<EditOutlinedIcon />}
                        onClick={() => onCorregir(fila)}
                      >
                        Corregir
                      </Button>
                    </TableCell>
                  )}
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
            saving={saving || invalidRows.length > 0}
            onDiscard={() => setDraft(savedDraft)}
            onSave={handleSave}
          />
        </Box>
      )}
    </Stack>
  );
}
