/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowDownwardOutlinedIcon from "@mui/icons-material/ArrowDownwardOutlined";
import ArrowUpwardOutlinedIcon from "@mui/icons-material/ArrowUpwardOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

/**
 * Components
 */
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { useGetMateriasQuery, useSyncPensumMutation } from "../academicoApi";

function toDraftRows(grado) {
  return (grado?.pensum ?? []).map((item, idx) => ({
    materia_id: item.materia_id,
    codigo: item.materia?.codigo ?? "",
    nombre: item.materia?.nombre ?? `Materia #${item.materia_id}`,
    es_pasantia: Boolean(item.materia?.es_pasantia),
    orden: item.orden ?? idx + 1,
    horas_semanales: item.horas_semanales ?? "",
    obligatoria: item.obligatoria ?? true,
  }));
}

/**
 * Editor del pensum de un grado (`PUT /academico/grados/:id/pensum`):
 * añade materias del catálogo único, ajusta orden, horas semanales y carácter
 * obligatorio.
 */
export default function PensumEditor({ open, planId, grado, canEdit, onClose }) {
  const [draft, setDraft] = useState(() => toDraftRows(grado));
  const [pickerInputValue, setPickerInputValue] = useState("");

  const { data: catalogo = [] } = useGetMateriasQuery({ activa: true }, { skip: !open });
  const [syncPensum, { isLoading: saving }] = useSyncPensumMutation();

  const idsEnBorrador = new Set(draft.map((item) => item.materia_id));
  const disponibles = catalogo.filter((m) => !idsEnBorrador.has(m.id));

  const addMateria = (_e, materia) => {
    if (!materia) return;
    setDraft((prev) => [
      ...prev,
      {
        materia_id: materia.id,
        codigo: materia.codigo,
        nombre: materia.nombre,
        es_pasantia: Boolean(materia.es_pasantia),
        orden: prev.length + 1,
        horas_semanales: "",
        obligatoria: true,
      },
    ]);
    setPickerInputValue("");
  };

  const moveRow = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((item, idx) => ({ ...item, orden: idx + 1 }));
    });
  };

  const updateRow = (materiaId, patch) => {
    setDraft((prev) => prev.map((item) => (item.materia_id === materiaId ? { ...item, ...patch } : item)));
  };

  const removeRow = (materiaId) => {
    setDraft((prev) => prev.filter((item) => item.materia_id !== materiaId).map((item, idx) => ({ ...item, orden: idx + 1 })));
  };

  const handleSave = async () => {
    if (!grado) return;
    const materias = draft.map((item, idx) => {
      const horas = item.horas_semanales === "" || item.horas_semanales === null ? null : Number.parseInt(item.horas_semanales, 10);
      return {
        materia_id: item.materia_id,
        orden: idx + 1,
        horas_semanales: Number.isNaN(horas) ? null : horas,
        obligatoria: Boolean(item.obligatoria),
      };
    });

    const res = await syncPensum({ gradoId: grado.id, planId, materias });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={saving ? undefined : onClose}
      aria-labelledby="pensum-editor-title"
      maxWidth="md"
      fullWidth
    >
      <DialogTitle id="pensum-editor-title">
        Pensum · {grado?.nombre ?? ""}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {canEdit && (
            <Autocomplete
              options={disponibles}
              value={null}
              inputValue={pickerInputValue}
              onInputChange={(_event, value) => setPickerInputValue(value)}
              onChange={addMateria}
              getOptionLabel={(opt) => `${opt.codigo} · ${opt.nombre}`}
              noOptionsText="No hay más materias activas disponibles"
              size="small"
              disabled={saving}
              renderInput={(params) => (
                <TextField {...params} label="Añadir materia al pensum" placeholder="Busca por código o nombre" />
              )}
            />
          )}

          {draft.length === 0 ? (
            <Typography variant="body2" color="textSecondary" sx={{ py: 2, textAlign: "center" }}>
              Este grado aún no tiene materias en su pensum.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {draft.map((item, idx) => (
                <Box
                  key={item.materia_id}
                  sx={{
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    alignItems: { sm: "center" },
                    justifyContent: "space-between",
                    gap: 1.5,
                    p: 1.5,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    bgcolor: "background.surface",
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0, flex: 1 }}>
                    <Chip label={idx + 1} size="small" variant="outlined" />
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {item.nombre}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          ({item.codigo})
                        </Typography>
                        {item.es_pasantia && <Chip label="Pasantía" size="small" color="secondary" />}
                      </Stack>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                    <TextField
                      type="number"
                      size="small"
                      label="Horas/sem"
                      value={item.horas_semanales}
                      disabled={!canEdit || saving}
                      onChange={(e) => updateRow(item.materia_id, { horas_semanales: e.target.value })}
                      slotProps={{ htmlInput: { min: 1, max: 40 } }}
                      sx={{ width: 100 }}
                    />

                    <FormControlLabel
                      sx={{ mr: 0 }}
                      control={
                        <Switch
                          size="small"
                          checked={Boolean(item.obligatoria)}
                          disabled={!canEdit || saving}
                          onChange={(e) => updateRow(item.materia_id, { obligatoria: e.target.checked })}
                        />
                      }
                      label={<Typography variant="caption">Obligatoria</Typography>}
                    />

                    {canEdit && (
                      <Stack direction="row" spacing={0.25}>
                        <IconButton
                          size="small"
                          aria-label={`Subir ${item.nombre}`}
                          disabled={idx === 0 || saving}
                          onClick={() => moveRow(idx, -1)}
                        >
                          <ArrowUpwardOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          aria-label={`Bajar ${item.nombre}`}
                          disabled={idx === draft.length - 1 || saving}
                          onClick={() => moveRow(idx, 1)}
                        >
                          <ArrowDownwardOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Quitar ${item.nombre}`}
                          disabled={saving}
                          onClick={() => removeRow(item.materia_id)}
                        >
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    )}
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={saving}>
          {canEdit ? "Cancelar" : "Cerrar"}
        </Button>
        {canEdit && (
          <Button variant="contained" loading={saving} onClick={handleSave}>
            Guardar pensum
          </Button>
        )}
      </DialogActions>
    </ResponsiveDialog>
  );
}
