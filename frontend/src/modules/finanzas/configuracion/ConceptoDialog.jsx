/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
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
import TextField from "@mui/material/TextField";

/**
 * Components
 */
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Components
 */
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { useGetPlanesQuery } from "../../academico/academicoApi";
import { useStoreConceptoMutation, useUpdateConceptoMutation } from "../finanzasApi";
import { MONEDA_LABELS, NIVEL_EDUCATIVO_LABELS, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

export default function ConceptoDialog({ open, concepto, onClose }) {
  const can = useCanAccess();
  const puedeVerPlanes = can({ permission: "academico.plan.show" });
  const { data: planes = [] } = useGetPlanesQuery(undefined, { skip: !open || !puedeVerPlanes });

  const isEdit = Boolean(concepto?.id);
  const [storeConcepto, { isLoading: isCreating }] = useStoreConceptoMutation();
  const [updateConcepto, { isLoading: isUpdating }] = useUpdateConceptoMutation();
  const isBusy = isCreating || isUpdating;

  const [nombre, setNombre] = useState(concepto?.nombre ?? "");
  const [tipo, setTipo] = useState(concepto?.tipo ?? "mensualidad");
  const [moneda, setMoneda] = useState(concepto?.moneda ?? "USD");
  const [monto, setMonto] = useState(concepto?.monto ?? "");
  const [nivel, setNivel] = useState(concepto?.nivel ?? "");
  const [planId, setPlanId] = useState(concepto?.plan_estudio_id ? String(concepto.plan_estudio_id) : "");
  const [aplicaBecados, setAplicaBecados] = useState(Boolean(concepto?.aplica_becados));
  const [activo, setActivo] = useState(concepto?.activo ?? true);

  const handlePlanChange = (nextPlanId) => {
    setPlanId(nextPlanId);
    if (nextPlanId) {
      const plan = planes.find((p) => String(p.id) === nextPlanId);
      if (plan?.nivel) setNivel(plan.nivel);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      nombre: nombre.trim(),
      tipo,
      moneda,
      monto: monto.trim(),
      nivel: nivel || null,
      plan_estudio_id: planId ? Number(planId) : null,
      aplica_becados: aplicaBecados,
      activo,
    };

    const res = isEdit
      ? await updateConcepto({ id: concepto.id, body })
      : await storeConcepto({ body });

    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog open={open} onClose={isBusy ? undefined : onClose} variant="fullScreen" fullWidth maxWidth="sm">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{isEdit ? "Editar concepto de cobro" : "Nuevo concepto de cobro"}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <TextField
              label="Nombre del concepto"
              size="small"
              required
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />

            <Box sx={GRID_2_SX}>
              <FormControl size="small" fullWidth>
                <InputLabel id="concepto-tipo-label">Tipo</InputLabel>
                <Select
                  labelId="concepto-tipo-label"
                  label="Tipo"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                >
                  {Object.entries(TIPO_CONCEPTO_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth>
                <InputLabel id="concepto-moneda-label">Moneda</InputLabel>
                <Select
                  labelId="concepto-moneda-label"
                  label="Moneda"
                  value={moneda}
                  onChange={(e) => setMoneda(e.target.value)}
                >
                  {Object.entries(MONEDA_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Box sx={GRID_2_SX}>
              <TextField
                label="Monto"
                size="small"
                required
                placeholder="Ej. 25.00"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />

              <FormControl size="small" fullWidth>
                <InputLabel id="concepto-nivel-label">Nivel (opcional)</InputLabel>
                <Select
                  labelId="concepto-nivel-label"
                  label="Nivel (opcional)"
                  value={nivel}
                  onChange={(e) => setNivel(e.target.value)}
                >
                  <MenuItem value="">Todos los niveles</MenuItem>
                  {Object.entries(NIVEL_EDUCATIVO_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {puedeVerPlanes && (
              <FormControl size="small" fullWidth>
                <InputLabel id="concepto-plan-label">Plan / mención (opcional)</InputLabel>
                <Select
                  labelId="concepto-plan-label"
                  label="Plan / mención (opcional)"
                  value={planId}
                  onChange={(e) => handlePlanChange(e.target.value)}
                >
                  <MenuItem value="">Todos los planes</MenuItem>
                  {planes.map((p) => (
                    <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <Stack spacing={0.5}>
              <FormControlLabel
                control={<Switch checked={aplicaBecados} onChange={(e) => setAplicaBecados(e.target.checked)} />}
                label="Cobrar también a estudiantes becados"
              />
              <FormControlLabel
                control={<Switch checked={activo} onChange={(e) => setActivo(e.target.checked)} />}
                label="Concepto activo"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isBusy}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={isBusy || !nombre.trim() || !monto.trim()}>
            {isBusy ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear concepto"}
          </Button>
        </DialogActions>
      </Box>
    </ResponsiveDialog>
  );
}
