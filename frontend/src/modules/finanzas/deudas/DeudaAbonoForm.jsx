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
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import { useAbonarDeudaMutation } from "../finanzasApi";
import { MONEDA_LABELS, formatMonto } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function montoSugerido(deuda, monedaRecibida) {
  if (monedaRecibida === deuda.moneda) return deuda.saldo_pendiente ?? "";
  if (deuda.moneda === "USD" && monedaRecibida === "VES" && deuda.equivalente_ves) {
    return deuda.equivalente_ves;
  }
  return "";
}

/**
 * Formulario inline para registrar abonos de taquilla o desde el monedero.
 */
export default function DeudaAbonoForm({ deuda, onDone, onCancel }) {
  const [abonarDeuda, { isLoading: isSaving }] = useAbonarDeudaMutation();

  const [origen, setOrigen] = useState("taquilla");
  const [monedaRecibida, setMonedaRecibida] = useState(deuda.moneda);
  const [monto, setMonto] = useState(() => deuda.saldo_pendiente ?? "");
  const [tasaBcv, setTasaBcv] = useState("");
  const [referencia, setReferencia] = useState("");
  const [observacion, setObservacion] = useState("");

  const esMonedero = origen === "monedero";
  const monedaEfectiva = esMonedero ? "USD" : monedaRecibida;
  const requiereConversion = monedaEfectiva !== deuda.moneda;

  const handleOrigenChange = (nextOrigen) => {
    setOrigen(nextOrigen);
    if (nextOrigen === "monedero") {
      setMonedaRecibida("USD");
      setMonto(deuda.moneda === "USD" ? deuda.saldo_pendiente ?? "" : "");
      setReferencia("");
    } else {
      setMonedaRecibida(deuda.moneda);
      setMonto(deuda.saldo_pendiente ?? "");
    }
  };

  const handleMonedaChange = (nextMoneda) => {
    setMonedaRecibida(nextMoneda);
    setMonto(montoSugerido(deuda, nextMoneda));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      origen,
      moneda_recibida: esMonedero ? "USD" : monedaRecibida,
      monto: monto.trim(),
      tasa_bcv: requiereConversion && tasaBcv.trim() ? tasaBcv.trim() : null,
      referencia: !esMonedero && referencia.trim() ? referencia.trim() : null,
      observacion: observacion.trim() || null,
    };

    const res = await abonarDeuda({ id: deuda.id, body });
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
          Registrar abono
        </Typography>

        <Box sx={GRID_2_SX}>
          <FormControl size="small" fullWidth>
            <InputLabel id="abono-origen-label">Origen del pago</InputLabel>
            <Select
              labelId="abono-origen-label"
              label="Origen del pago"
              value={origen}
              onChange={(e) => handleOrigenChange(e.target.value)}
            >
              <MenuItem value="taquilla">Taquilla (efectivo / pago recibido)</MenuItem>
              <MenuItem value="monedero">Monedero del representante</MenuItem>
            </Select>
          </FormControl>

          {!esMonedero ? (
            <FormControl size="small" fullWidth>
              <InputLabel id="abono-moneda-label">Moneda recibida</InputLabel>
              <Select
                labelId="abono-moneda-label"
                label="Moneda recibida"
                value={monedaRecibida}
                onChange={(e) => handleMonedaChange(e.target.value)}
              >
                {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <Alert severity="info" sx={{ py: 0.25, alignItems: "center" }}>
              Saldo disponible: <strong>{formatMonto(deuda.monedero_saldo, "USD")}</strong>
            </Alert>
          )}
        </Box>

        <Box sx={GRID_2_SX}>
          <TextField
            label={`Monto recibido (${monedaEfectiva})`}
            size="small"
            required
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
          />
          {requiereConversion && (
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
          {!esMonedero && (
            <TextField
              label="Referencia (opcional)"
              size="small"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
            />
          )}
          <TextField
            label="Observación (opcional)"
            size="small"
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
          />
        </Box>

        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button size="small" onClick={onCancel} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" size="small" variant="contained" disabled={isSaving || !monto.trim()}>
            Confirmar abono
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
