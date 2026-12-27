/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import { useAjustarMonederoMutation } from "../finanzasApi";
import { MONEDA_LABELS } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

/**
 * Formulario inline para registrar créditos o débitos manuales sobre un monedero.
 */
export default function AjusteMonederoForm({ userId, onDone, onCancel }) {
  const [ajustarMonedero, { isLoading: isSaving }] = useAjustarMonederoMutation();

  const [direccion, setDireccion] = useState("credito");
  const [monedaRecibida, setMonedaRecibida] = useState("USD");
  const [monto, setMonto] = useState("");
  const [tasaBcv, setTasaBcv] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [referencia, setReferencia] = useState("");
  const [autoAplicar, setAutoAplicar] = useState(true);

  const esCredito = direccion === "credito";
  const esVes = esCredito && monedaRecibida === "VES";

  const handleDireccionChange = (nextDir) => {
    setDireccion(nextDir);
    if (nextDir === "debito") {
      setMonedaRecibida("USD");
      setTasaBcv("");
      setAutoAplicar(false);
    } else {
      setAutoAplicar(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId) return;

    const body = {
      direccion,
      moneda_recibida: esCredito ? monedaRecibida : "USD",
      ...(esVes
        ? {
            monto_recibido: monto.trim(),
            tasa_bcv: tasaBcv.trim() || null,
          }
        : {
            monto: monto.trim(),
          }),
      descripcion: descripcion.trim(),
      referencia: referencia.trim() || null,
      ...(esCredito ? { auto_aplicar_deudas: autoAplicar } : {}),
    };

    const res = await ajustarMonedero({ userId, body });
    if (!res.error) onDone?.();
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        p: 2,
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
      }}
    >
      <Stack spacing={2}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Ajuste manual de monedero
        </Typography>

        <Box sx={GRID_2_SX}>
          <FormControl size="small" fullWidth>
            <InputLabel id="ajuste-direccion-label">Tipo de ajuste</InputLabel>
            <Select
              labelId="ajuste-direccion-label"
              label="Tipo de ajuste"
              value={direccion}
              onChange={(e) => handleDireccionChange(e.target.value)}
            >
              <MenuItem value="credito">Crédito / Recarga</MenuItem>
              <MenuItem value="debito">Débito / Descuento</MenuItem>
            </Select>
          </FormControl>

          {esCredito ? (
            <FormControl size="small" fullWidth>
              <InputLabel id="ajuste-moneda-label">Moneda recibida</InputLabel>
              <Select
                labelId="ajuste-moneda-label"
                label="Moneda recibida"
                value={monedaRecibida}
                onChange={(e) => setMonedaRecibida(e.target.value)}
              >
                {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <Alert severity="info" sx={{ py: 0.25, alignItems: "center" }}>
              Los débitos manuales se expresan únicamente en USD.
            </Alert>
          )}
        </Box>

        <Box sx={GRID_2_SX}>
          <TextField
            label={esVes ? "Monto recibido (Bs.)" : "Monto (USD)"}
            size="small"
            required
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
          />

          {esVes && (
            <TextField
              label="Tasa BCV (opcional)"
              size="small"
              placeholder="Vacío usa tasa BCV vigente"
              value={tasaBcv}
              onChange={(e) => setTasaBcv(e.target.value)}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />
          )}
        </Box>

        <Box sx={GRID_2_SX}>
          <TextField
            label="Descripción"
            size="small"
            required
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
          <TextField
            label="Referencia (opcional)"
            size="small"
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
          />
        </Box>

        {esCredito && (
          <FormControlLabel
            control={
              <Checkbox
                checked={autoAplicar}
                onChange={(e) => setAutoAplicar(e.target.checked)}
              />
            }
            label="Auto-aplicar a deudas pendientes del representante"
          />
        )}

        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button size="small" onClick={onCancel} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            size="small"
            variant="contained"
            disabled={isSaving || !monto.trim() || !descripcion.trim()}
          >
            Registrar ajuste
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
