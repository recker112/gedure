/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { useCopiarSeccionesPeriodoMutation } from "../academicoApi";
import { ESTADO_PERIODO_META } from "../academicoLabels";

function CopiarSeccionesForm({ periodoDestino, periodos, defaultOrigenId, onClose, onCopied }) {
  const origenes = periodos.filter((p) => p.id !== periodoDestino.id);
  const initialOrigen =
    origenes.find((p) => p.id === defaultOrigenId)?.id ??
    origenes.find((p) => p.estado === "activo")?.id ??
    origenes[0]?.id ??
    "";

  const [origenId, setOrigenId] = useState(initialOrigen ? String(initialOrigen) : "");
  const [incluirGuia, setIncluirGuia] = useState(true);
  const [incluirAsignaciones, setIncluirAsignaciones] = useState(true);

  const [copiarSecciones, { isLoading: copying }] = useCopiarSeccionesPeriodoMutation();

  const handleConfirm = async () => {
    if (!origenId) return;
    const res = await copiarSecciones({
      periodoDestinoId: periodoDestino.id,
      periodo_origen_id: Number(origenId),
      incluir_docente_guia: incluirGuia,
      incluir_asignaciones: incluirAsignaciones,
    });
    if (!res.error) {
      onCopied?.(res.data?.data);
      onClose();
    }
  };

  return (
    <>
      <DialogTitle id="copiar-secciones-title">
        Copiar secciones hacia {periodoDestino.nombre}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ pt: 0.5 }}>
          <Typography variant="body2" color="textSecondary">
            Copia las secciones activas (de planes activos) desde otro periodo. Si alguna sección ya existe en{" "}
            <strong>{periodoDestino.nombre}</strong>, se omite automáticamente sin duplicar.
          </Typography>

          <FormControl size="small" fullWidth required disabled={copying}>
            <InputLabel id="copiar-secciones-origen">Periodo de origen</InputLabel>
            <Select
              labelId="copiar-secciones-origen"
              label="Periodo de origen"
              value={origenId}
              onChange={(e) => setOrigenId(e.target.value)}
            >
              {origenes.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>
                  {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado}) · {p.secciones_count ?? 0} secciones
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Stack spacing={1}>
            <FormControlLabel
              control={
                <Switch
                  checked={incluirGuia}
                  onChange={(e) => setIncluirGuia(e.target.checked)}
                  disabled={copying}
                />
              }
              label="Copiar profesores guía (solo los que sigan activos)"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={incluirAsignaciones}
                  onChange={(e) => setIncluirAsignaciones(e.target.checked)}
                  disabled={copying}
                />
              }
              label="Copiar asignaciones de profesores por materia"
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={copying}>
          Cancelar
        </Button>
        <Button variant="contained" loading={copying} disabled={!origenId} onClick={handleConfirm}>
          Copiar secciones
        </Button>
      </DialogActions>
    </>
  );
}

/**
 * Diálogo para clonar las secciones de un periodo escolar hacia otro
 * (`POST /academico/periodos/:id/copiar-secciones`).
 */
export default function CopiarSeccionesDialog({ open, periodoDestino, periodos, defaultOrigenId, onClose, onCopied }) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      aria-labelledby="copiar-secciones-title"
      maxWidth="sm"
      fullWidth
    >
      {open && periodoDestino && (
        <CopiarSeccionesForm
          key={`${periodoDestino.id}-${defaultOrigenId ?? ""}`}
          periodoDestino={periodoDestino}
          periodos={periodos}
          defaultOrigenId={defaultOrigenId}
          onClose={onClose}
          onCopied={onCopied}
        />
      )}
    </ResponsiveDialog>
  );
}
