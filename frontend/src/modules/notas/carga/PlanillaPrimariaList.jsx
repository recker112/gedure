import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveBar from "../../../components/ui/SaveBar";
import { useSaveNotasLapsoMutation } from "../notasApi";
import {
  NOTA_LITERAL_META,
  NOTA_LITERAL_OPTIONS,
  ORIGEN_NOTA_META,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";

function buildInitialDraft(estudiantes) {
  const map = {};
  for (const fila of estudiantes) {
    map[fila.inscripcion_id] = {
      nota_literal: fila.nota?.nota_literal ?? "",
      descripcion: fila.nota?.descripcion ?? "",
    };
  }
  return map;
}

function rowChanged(curr, prev) {
  return (
    (curr?.nota_literal ?? "") !== (prev?.nota_literal ?? "") ||
    (curr?.descripcion ?? "").trim() !== (prev?.descripcion ?? "").trim()
  );
}

/**
 * Planilla cualitativa de Primaria: literal `A–E` + descripción obligatoria
 * por estudiante (sin notas numéricas).
 */
export default function PlanillaPrimariaList({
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
  const [saveNotas, { isLoading: saving }] = useSaveNotasLapsoMutation();

  const changedRows = estudiantes.filter((fila) =>
    rowChanged(draft[fila.inscripcion_id], savedDraft[fila.inscripcion_id]),
  );

  const incompleteRows = changedRows.filter((fila) => {
    const entry = draft[fila.inscripcion_id] ?? { nota_literal: "", descripcion: "" };
    return !entry.nota_literal || entry.descripcion.trim() === "";
  });

  const dirty = puedeEditar && changedRows.length > 0;

  const updateField = (inscripcionId, field, value) => {
    setDraft((prev) => ({
      ...prev,
      [inscripcionId]: {
        ...(prev[inscripcionId] ?? { nota_literal: "", descripcion: "" }),
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    if (incompleteRows.length > 0 || changedRows.length === 0) return;
    const notas = changedRows.map((fila) => {
      const entry = draft[fila.inscripcion_id];
      return {
        inscripcion_id: fila.inscripcion_id,
        nota_literal: entry.nota_literal,
        descripcion: entry.descripcion.trim(),
      };
    });
    await saveNotas({ seccionId, materiaId, lapsoId, notas });
  };

  return (
    <Stack spacing={2}>
      {dirty && incompleteRows.length > 0 && (
        <Alert severity="error">
          Cada calificación modificada en Primaria requiere seleccionar un literal (A–E) y escribir su descripción cualitativa.
        </Alert>
      )}

      <Stack spacing={1.5}>
        {estudiantes.map((fila, idx) => {
          const entry = puedeEditar
            ? (draft[fila.inscripcion_id] ?? { nota_literal: "", descripcion: "" })
            : (savedDraft[fila.inscripcion_id] ?? { nota_literal: "", descripcion: "" });
          const modified =
            puedeEditar && rowChanged(entry, savedDraft[fila.inscripcion_id]);
          const literalMeta = entry.nota_literal ? NOTA_LITERAL_META[entry.nota_literal] : null;
          const origenMeta = fila.nota?.origen
            ? (ORIGEN_NOTA_META[fila.nota.origen] ?? { label: fila.nota.origen, color: "default" })
            : null;
          const nombre = formatNombreEstudiante(fila.estudiante);

          return (
            <Box
              key={fila.inscripcion_id}
              sx={{
                p: 2,
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                bgcolor: "background.surface",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", mb: 1.5 }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {fila.numero_lista ?? idx + 1}. {nombre}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                    {formatCedula(fila.estudiante)}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  {literalMeta ? (
                    <Chip label={literalMeta.label} size="small" color={literalMeta.color} />
                  ) : (
                    <Chip label="Sin cargar" size="small" variant="outlined" />
                  )}
                  {origenMeta && (
                    <Chip label={origenMeta.label} size="small" color={origenMeta.color} variant="outlined" />
                  )}
                  {!puedeEditar && puedeCorregir && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      startIcon={<EditOutlinedIcon />}
                      onClick={() => onCorregir(fila)}
                    >
                      Corregir
                    </Button>
                  )}
                </Stack>
              </Stack>

              {puedeEditar ? (
                <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: "flex-start" }}>
                  <FormControl
                    size="small"
                    required
                    error={modified && !entry.nota_literal}
                    sx={{ minWidth: { xs: "100%", md: 220 } }}
                  >
                    <InputLabel id={`literal-${fila.inscripcion_id}`}>Literal</InputLabel>
                    <Select
                      labelId={`literal-${fila.inscripcion_id}`}
                      label="Literal"
                      value={entry.nota_literal}
                      disabled={saving}
                      onChange={(e) => updateField(fila.inscripcion_id, "nota_literal", e.target.value)}
                    >
                      <MenuItem value="">Sin asignar</MenuItem>
                      {NOTA_LITERAL_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    size="small"
                    required
                    multiline
                    minRows={2}
                    fullWidth
                    label={`Descripción de ${nombre}`}
                    placeholder="Describe el desempeño y avances observados durante el lapso…"
                    value={entry.descripcion}
                    disabled={saving}
                    error={modified && entry.descripcion.trim() === ""}
                    onChange={(e) => updateField(fila.inscripcion_id, "descripcion", e.target.value)}
                  />
                </Stack>
              ) : (
                <Typography variant="body2" color={entry.descripcion ? "text.primary" : "text.secondary"}>
                  {entry.descripcion || "Sin descripción registrada."}
                </Typography>
              )}
            </Box>
          );
        })}
      </Stack>

      {dirty && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.25, overflow: "hidden" }}>
          <SaveBar
            dirty={dirty}
            saving={saving || incompleteRows.length > 0}
            onDiscard={() => setDraft(savedDraft)}
            onSave={handleSave}
          />
        </Box>
      )}
    </Stack>
  );
}
