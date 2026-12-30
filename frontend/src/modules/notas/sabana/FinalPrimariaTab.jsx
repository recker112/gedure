import { useState } from "react";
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
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SaveBar from "../../../components/ui/SaveBar";
import {
  useGetFinalPrimariaQuery,
  useSaveFinalPrimariaMutation,
} from "../notasApi";
import {
  NOTA_LITERAL_META,
  NOTA_LITERAL_OPTIONS,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";

function buildDraft(estudiantes) {
  const map = {};
  for (const est of estudiantes) {
    map[est.inscripcion_id] = {
      nota_literal: est.calificacion_final?.nota_literal ?? "",
      apreciacion_final: est.calificacion_final?.apreciacion_final ?? "",
    };
  }
  return map;
}

function rowChanged(curr, prev) {
  return (
    (curr?.nota_literal ?? "") !== (prev?.nota_literal ?? "") ||
    (curr?.apreciacion_final ?? "").trim() !== (prev?.apreciacion_final ?? "").trim()
  );
}

function FinalPrimariaEditor({ seccionId, data }) {
  const estudiantes = data.estudiantes ?? [];
  const editable = Boolean(data.puede_confirmar);
  const saved = buildDraft(estudiantes);
  const [draft, setDraft] = useState(() => saved);
  const [saveFinal, { isLoading: saving }] = useSaveFinalPrimariaMutation();

  const changedRows = estudiantes.filter((est) =>
    rowChanged(draft[est.inscripcion_id], saved[est.inscripcion_id]),
  );
  const incompleteRows = changedRows.filter((est) => {
    const entry = draft[est.inscripcion_id] ?? { nota_literal: "", apreciacion_final: "" };
    return !entry.nota_literal || entry.apreciacion_final.trim() === "";
  });

  const dirty = editable && changedRows.length > 0;

  const updateRow = (inscId, patch) => {
    setDraft((prev) => ({
      ...prev,
      [inscId]: {
        ...(prev[inscId] ?? { nota_literal: "", apreciacion_final: "" }),
        ...patch,
      },
    }));
  };

  const handleSave = async () => {
    if (incompleteRows.length > 0 || changedRows.length === 0) return;
    const calificaciones = changedRows.map((est) => ({
      inscripcion_id: est.inscripcion_id,
      nota_literal: draft[est.inscripcion_id].nota_literal,
      apreciacion_final: draft[est.inscripcion_id].apreciacion_final.trim(),
    }));
    await saveFinal({ seccionId, calificaciones });
  };

  return (
    <Stack spacing={2}>
      {!editable && (
        <Alert severity="info">
          {data.periodo_cerrado
            ? "El periodo escolar está cerrado. La calificación final anual está en solo lectura."
            : "Solo el docente guía de esta sección o administración pueden confirmar la calificación final anual."}
        </Alert>
      )}

      {dirty && incompleteRows.length > 0 && (
        <Alert severity="error">
          Cada estudiante modificado requiere seleccionar un literal final (A–E) y escribir su apreciación descriptiva anual.
        </Alert>
      )}

      {estudiantes.map((est, idx) => {
        const entry = editable
          ? (draft[est.inscripcion_id] ?? { nota_literal: "", apreciacion_final: "" })
          : (saved[est.inscripcion_id] ?? { nota_literal: "", apreciacion_final: "" });
        const modified = editable && rowChanged(entry, saved[est.inscripcion_id]);
        const nombre = formatNombreEstudiante(est.estudiante);
        const finalMeta = entry.nota_literal ? NOTA_LITERAL_META[entry.nota_literal] : null;
        const lapsos = est.lapsos ?? {};

        return (
          <Box
            key={est.inscripcion_id}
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
                  {est.numero_lista ?? idx + 1}. {nombre}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                  {formatCedula(est.estudiante)}
                </Typography>
              </Box>

              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                {[1, 2, 3].map((n) => (
                  <Chip
                    key={n}
                    size="small"
                    variant="outlined"
                    label={`L${n}: ${lapsos[n] ?? lapsos[String(n)] ?? "—"}`}
                  />
                ))}
                {est.literal_sugerido && (
                  <Chip
                    size="small"
                    color="info"
                    variant="outlined"
                    label={`Sugerido: ${est.literal_sugerido}`}
                  />
                )}
                {finalMeta && <Chip size="small" color={finalMeta.color} label={`Final: ${finalMeta.value}`} />}
              </Stack>
            </Stack>

            {editable ? (
              <Stack spacing={1.5}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
                  <FormControl
                    size="small"
                    required
                    error={modified && !entry.nota_literal}
                    sx={{ minWidth: { xs: "100%", sm: 220 } }}
                  >
                    <InputLabel id={`final-lit-${est.inscripcion_id}`}>Literal final</InputLabel>
                    <Select
                      labelId={`final-lit-${est.inscripcion_id}`}
                      label="Literal final"
                      value={entry.nota_literal}
                      disabled={saving}
                      onChange={(e) => updateRow(est.inscripcion_id, { nota_literal: e.target.value })}
                    >
                      <MenuItem value="">Sin confirmar</MenuItem>
                      {NOTA_LITERAL_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {est.literal_sugerido && entry.nota_literal !== est.literal_sugerido && (
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<AutoAwesomeOutlinedIcon />}
                      disabled={saving}
                      onClick={() => updateRow(est.inscripcion_id, { nota_literal: est.literal_sugerido })}
                    >
                      Usar sugerido ({est.literal_sugerido})
                    </Button>
                  )}
                </Stack>

                <TextField
                  size="small"
                  required
                  multiline
                  minRows={2}
                  fullWidth
                  label={`Apreciación final de ${nombre}`}
                  placeholder="Resumen cualitativo anual de los logros y recomendaciones para el próximo grado…"
                  value={entry.apreciacion_final}
                  disabled={saving}
                  error={modified && entry.apreciacion_final.trim() === ""}
                  onChange={(e) => updateRow(est.inscripcion_id, { apreciacion_final: e.target.value })}
                />
              </Stack>
            ) : (
              <Typography variant="body2" color={entry.apreciacion_final ? "text.primary" : "text.secondary"}>
                {entry.apreciacion_final || "Aún sin apreciación final confirmada."}
              </Typography>
            )}
          </Box>
        );
      })}

      {dirty && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.25, overflow: "hidden" }}>
          <SaveBar
            dirty={dirty}
            saving={saving || incompleteRows.length > 0}
            onDiscard={() => setDraft(saved)}
            onSave={handleSave}
          />
        </Box>
      )}
    </Stack>
  );
}

/**
 * Pestaña «Calificación final» (solo Primaria): muestra los literales de los
 * 3 lapsos, el literal sugerido y permite confirmar en lote el cierre anual.
 */
export default function FinalPrimariaTab({ seccionId }) {
  const { data, isLoading, isError, refetch } = useGetFinalPrimariaQuery(seccionId);

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={120} />
      </Stack>
    );
  }

  if (isError || !data) {
    return <LoadError title="No se pudo cargar la calificación final de Primaria" onRetry={refetch} />;
  }

  if ((data.estudiantes ?? []).length === 0) {
    return (
      <EmptyState
        icon={GradingOutlinedIcon}
        title="Sin estudiantes inscritos"
        text="Esta sección no tiene estudiantes activos inscritos."
      />
    );
  }

  const sig = data.estudiantes
    .map((e) => `${e.inscripcion_id}:${e.calificacion_final?.nota_literal ?? ""}:${e.calificacion_final?.confirmada_at ?? ""}`)
    .join("|");

  return <FinalPrimariaEditor key={`fp-${seccionId}-${sig}`} seccionId={seccionId} data={data} />;
}
