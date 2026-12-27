/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "../../components/ui/SectionLabel";
import { formatDate } from "../../components/utils/dates";

/**
 * Module
 */
import { formatMonto, formatTasa } from "../finanzas/finanzasLabels";

const GRID_SX = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    md: "repeat(3, minmax(0, 1fr))",
  },
  gap: 2,
};

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: 2,
  minWidth: 0,
};

/**
 * Tarjetas de resumen y avisos informativos del portal financiero del representante.
 */
export default function MisFinanzasResumenBar({ resumen }) {
  if (!resumen) return null;

  const bloqueados = resumen.estudiantes_bloqueados ?? [];

  return (
    <Stack spacing={2} sx={{ mb: 3 }}>
      <Box sx={GRID_SX}>
        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 0.75 }}>Crédito escolar (monedero)</SectionLabel>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              color: resumen.saldo_centavos > 0 ? "success.main" : "text.primary",
            }}
          >
            {formatMonto(resumen.saldo, "USD")}
          </Typography>
          {resumen.equivalente_ves && (
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
              ≈ {formatMonto(resumen.equivalente_ves, "VES")}
            </Typography>
          )}
          <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
            {formatTasa(resumen.tasa_vigente?.tasa)}
            {resumen.tasa_vigente?.fecha_valor ? ` (${formatDate(resumen.tasa_vigente.fecha_valor)})` : ""}
          </Typography>
        </Box>

        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 0.75 }}>Por pagar</SectionLabel>
          <Typography variant="h5" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {formatMonto(resumen.pendiente_usd, "USD")}
          </Typography>
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
            {resumen.pendiente_ves_centavos > 0 ? `${formatMonto(resumen.pendiente_ves, "VES")} · ` : ""}
            {resumen.deudas_abiertas_count ?? 0}{" "}
            {resumen.deudas_abiertas_count === 1 ? "abierta" : "abiertas"}
          </Typography>
        </Box>

        <Box sx={CARD_SX}>
          <SectionLabel sx={{ mb: 0.75 }}>Vencido</SectionLabel>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              color: resumen.vencido_usd_centavos > 0 ? "error.main" : "text.primary",
            }}
          >
            {formatMonto(resumen.vencido_usd, "USD")}
          </Typography>
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
            {resumen.vencido_ves_centavos > 0 ? `${formatMonto(resumen.vencido_ves, "VES")} · ` : ""}
            {resumen.deudas_vencidas_count ?? 0}{" "}
            {resumen.deudas_vencidas_count === 1 ? "vencida" : "vencidas"}
          </Typography>
        </Box>
      </Box>

      <Alert severity="info">
        Tu crédito escolar se resguarda en dólares referenciales (USD) para proteger tu saldo frente a variaciones cambiarias.
        Cada recarga realizada en bolívares conserva registrada la tasa oficial del BCV del día como respaldo.
      </Alert>

      {bloqueados.length > 0 && (
        <Alert severity="warning">
          Boletas y calificaciones retenidas por morosidad para:{" "}
          <strong>{bloqueados.map((e) => e.nombre).join(", ")}</strong>. Salda las deudas vencidas para restablecer el acceso.
        </Alert>
      )}
    </Stack>
  );
}
