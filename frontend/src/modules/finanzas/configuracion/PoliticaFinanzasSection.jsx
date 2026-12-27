/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  useGetConfiguracionQuery,
  useUpdateConfiguracionMutation,
} from "../finanzasApi";
import {
  ALCANCE_BLOQUEO_LABELS,
  MESES_OPTIONS,
  MONEDA_LABELS,
} from "../finanzasLabels";

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: { xs: 2.5, sm: 3 },
  minWidth: 0,
};

const FIELD_GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function PoliticaForm({ config }) {
  const [updateConfig, { isLoading: isSaving }] = useUpdateConfiguracionMutation();
  const [monedaDefecto, setMonedaDefecto] = useState(config.moneda_defecto ?? "USD");
  const [diaVencimiento, setDiaVencimiento] = useState(String(config.dia_vencimiento_mensualidad ?? 5));
  const [generacionActiva, setGeneracionActiva] = useState(Boolean(config.generacion_mensual_activa));
  const [diaGeneracion, setDiaGeneracion] = useState(String(config.dia_generacion_mensual ?? 1));
  const [meses, setMeses] = useState(Array.isArray(config.meses_generacion) ? config.meses_generacion : []);
  const [autoCobrar, setAutoCobrar] = useState(Boolean(config.auto_cobrar_mensualidad));
  const [bloquearPorMora, setBloquearPorMora] = useState(Boolean(config.bloquear_boletas_por_mora));
  const [diasGracia, setDiasGracia] = useState(String(config.dias_gracia_mora ?? 5));
  const [umbral, setUmbral] = useState(String(config.umbral_deudas_vencidas_bloqueo ?? 1));
  const [alcance, setAlcance] = useState(config.bloquear_alcance ?? "estudiante");
  const [mensaje, setMensaje] = useState(config.mensaje_bloqueo_boleta ?? "");
  const [permitirTransf, setPermitirTransf] = useState(Boolean(config.permitir_transferencia_monedero));
  const [autoAplicarPagos, setAutoAplicarPagos] = useState(Boolean(config.auto_aplicar_pagos_verificados));
  const [ventanaDias, setVentanaDias] = useState(String(config.conciliacion_ventana_dias ?? 1));
  const [digitosRef, setDigitosRef] = useState(String(config.conciliacion_digitos_referencia ?? 6));

  const toggleMes = (value) => {
    setMeses((prev) =>
      prev.includes(value) ? prev.filter((m) => m !== value) : [...prev, value].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await updateConfig({
      body: {
        moneda_defecto: monedaDefecto,
        dia_vencimiento_mensualidad: Number(diaVencimiento),
        generacion_mensual_activa: generacionActiva,
        dia_generacion_mensual: Number(diaGeneracion),
        meses_generacion: meses.length > 0 ? meses : null,
        auto_cobrar_mensualidad: autoCobrar,
        dias_gracia_mora: Number(diasGracia),
        bloquear_boletas_por_mora: bloquearPorMora,
        umbral_deudas_vencidas_bloqueo: Number(umbral),
        bloquear_alcance: alcance,
        mensaje_bloqueo_boleta: mensaje.trim() || null,
        permitir_transferencia_monedero: permitirTransf,
        auto_aplicar_pagos_verificados: autoAplicarPagos,
        conciliacion_ventana_dias: Number(ventanaDias),
        conciliacion_digitos_referencia: Number(digitosRef),
      },
    });
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={3}>
        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 1.5 }}>Cobros y generación automática mensual</SectionLabel>
          <Stack spacing={2.5}>
            <Box sx={FIELD_GRID_SX}>
              <FormControl size="small" fullWidth>
                <InputLabel id="fin-moneda-defecto-label">Moneda por defecto</InputLabel>
                <Select
                  labelId="fin-moneda-defecto-label"
                  label="Moneda por defecto"
                  value={monedaDefecto}
                  onChange={(e) => setMonedaDefecto(e.target.value)}
                >
                  {Object.entries(MONEDA_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Día de vencimiento mensual (1–28)"
                type="number"
                size="small"
                required
                value={diaVencimiento}
                onChange={(e) => setDiaVencimiento(e.target.value)}
                slotProps={{ htmlInput: { min: 1, max: 28 } }}
              />
            </Box>

            <FormControlLabel
              control={<Switch checked={generacionActiva} onChange={(e) => setGeneracionActiva(e.target.checked)} />}
              label="Activar generación automática mensual de deudas"
            />

            <Box sx={FIELD_GRID_SX}>
              <TextField
                label="Día de emisión automática (1–28)"
                type="number"
                size="small"
                required
                value={diaGeneracion}
                onChange={(e) => setDiaGeneracion(e.target.value)}
                slotProps={{ htmlInput: { min: 1, max: 28 } }}
              />
              <FormControlLabel
                control={<Switch checked={autoCobrar} onChange={(e) => setAutoCobrar(e.target.checked)} />}
                label="Auto-cobrar del monedero al emitir mensualidad"
              />
            </Box>

            <Box>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                Meses habilitados (sin selección = todos los meses del año)
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
                {MESES_OPTIONS.map((m) => {
                  const selected = meses.includes(m.value);
                  return (
                    <Chip
                      key={m.value}
                      label={m.label}
                      aria-label={m.full}
                      clickable
                      size="small"
                      color={selected ? "primary" : "default"}
                      variant={selected ? "filled" : "outlined"}
                      onClick={() => toggleMes(m.value)}
                    />
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </Box>

        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 1.5 }}>Morosidad y retención de boletas</SectionLabel>
          <Stack spacing={2.5}>
            <FormControlLabel
              control={<Switch checked={bloquearPorMora} onChange={(e) => setBloquearPorMora(e.target.checked)} />}
              label="Retener boletas y calificaciones cuando haya deudas vencidas"
            />

            <Box sx={FIELD_GRID_SX}>
              <TextField
                label="Días de gracia antes de mora"
                type="number"
                size="small"
                required
                value={diasGracia}
                onChange={(e) => setDiasGracia(e.target.value)}
                helperText="Usa 0 para bloquear al día siguiente del vencimiento."
                slotProps={{ htmlInput: { min: 0, max: 60 } }}
              />
              <TextField
                label="Umbral de deudas vencidas"
                type="number"
                size="small"
                required
                value={umbral}
                onChange={(e) => setUmbral(e.target.value)}
                helperText="1 = bloquea a partir de cualquier deuda vencida."
                slotProps={{ htmlInput: { min: 1, max: 24 } }}
              />
            </Box>

            <FormControl size="small" fullWidth>
              <InputLabel id="fin-alcance-label">Alcance del bloqueo</InputLabel>
              <Select
                labelId="fin-alcance-label"
                label="Alcance del bloqueo"
                value={alcance}
                onChange={(e) => setAlcance(e.target.value)}
              >
                {Object.entries(ALCANCE_BLOQUEO_LABELS).map(([k, label]) => (
                  <MenuItem key={k} value={k}>{label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Mensaje personalizado al representante (opcional)"
              size="small"
              multiline
              minRows={2}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
            />
          </Stack>
        </Box>

        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 1.5 }}>Conciliación y acreditación de pagos</SectionLabel>
          <Stack spacing={2.5}>
            <FormControlLabel
              control={<Switch checked={autoAplicarPagos} onChange={(e) => setAutoAplicarPagos(e.target.checked)} />}
              label="Aplicar automáticamente pagos verificados a deudas abiertas por defecto"
            />
            <Typography variant="caption" color="textSecondary" sx={{ mt: -1.5 }}>
              Cada representante puede cambiar esta preferencia al reportar un pago para dejar el saldo libre en su monedero.
            </Typography>
            <Box sx={FIELD_GRID_SX}>
              <TextField
                label="Ventana de días en conciliación (± días)"
                type="number"
                size="small"
                required
                value={ventanaDias}
                onChange={(e) => setVentanaDias(e.target.value)}
                helperText="Tolerancia entre fecha del pago y fecha bancaria (0–5)."
                slotProps={{ htmlInput: { min: 0, max: 5 } }}
              />
              <FormControl size="small" fullWidth>
                <InputLabel id="fin-digitos-ref-label">Comparación de referencia</InputLabel>
                <Select
                  labelId="fin-digitos-ref-label"
                  label="Comparación de referencia"
                  value={digitosRef}
                  onChange={(e) => setDigitosRef(e.target.value)}
                >
                  <MenuItem value="0">Exacta completa</MenuItem>
                  {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                    <MenuItem key={n} value={String(n)}>Últimos {n} dígitos</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Stack>
        </Box>

        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 1.5 }}>Autoservicio de monedero</SectionLabel>
          <FormControlLabel
            control={<Switch checked={permitirTransf} onChange={(e) => setPermitirTransf(e.target.checked)} />}
            label="Permitir transferencias de saldo entre representantes (por cédula exacta)"
          />
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5 }}>
            Desactivado por defecto. Al habilitarlo, el representante podrá transferir saldo a otra cuenta activa desde Mis finanzas.
          </Typography>
        </Box>

        <Box>
          <Button type="submit" variant="contained" disabled={isSaving}>
            {isSaving ? "Guardando..." : "Guardar configuración"}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}

export default function PoliticaFinanzasSection() {
  const { data: config, isLoading, isError, refetch } = useGetConfiguracionQuery();

  if (isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={240} />
        <Skeleton variant="rounded" height={220} />
      </Stack>
    );
  }

  if (isError || !config) {
    return <LoadError title="No se pudo cargar la configuración financiera" onRetry={refetch} />;
  }

  return <PoliticaForm key={config.updated_at ?? "init"} config={config} />;
}
