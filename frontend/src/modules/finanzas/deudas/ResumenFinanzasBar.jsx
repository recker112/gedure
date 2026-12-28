/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDate } from "../../../components/utils/dates";

/**
 * Module
 */
import { useGetResumenFinanzasQuery } from "../finanzasApi";
import { formatMonto, formatTasa } from "../finanzasLabels";

const GRID_SX = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    sm: "repeat(2, minmax(0, 1fr))",
    lg: "repeat(4, minmax(0, 1fr))",
  },
  gap: 2,
  mb: 3,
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
 * Barra superior de indicadores consolidados de cartera y tasa BCV vigente.
 */
export default function ResumenFinanzasBar({ periodoId }) {
  const { data, isLoading, isError } = useGetResumenFinanzasQuery(
    periodoId ? { periodo_escolar_id: periodoId } : {},
  );

  if (isLoading) {
    return (
      <Box sx={GRID_SX}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={96} />
        ))}
      </Box>
    );
  }

  if (isError || !data) {
    return (
      <Alert severity="warning" sx={{ mb: 3 }}>
        No se pudo cargar el resumen financiero en este momento.
      </Alert>
    );
  }

  return (
    <Box sx={GRID_SX}>
      <Box sx={CARD_SX}>
        <SectionLabel sx={{ mb: 0.75 }}>Por cobrar</SectionLabel>
        <Typography variant="h5" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
          {formatMonto(data.por_cobrar_usd, "USD")}
        </Typography>
        {data.por_cobrar_ves_centavos > 0 && (
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
            {formatMonto(data.por_cobrar_ves, "VES")}
          </Typography>
        )}
      </Box>

      <Box sx={CARD_SX}>
        <SectionLabel sx={{ mb: 0.75 }}>Vencido</SectionLabel>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
            color: data.vencido_usd_centavos > 0 ? "error.main" : "text.primary",
          }}
        >
          {formatMonto(data.vencido_usd, "USD")}
        </Typography>
        <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
          {data.vencido_ves_centavos > 0 ? `${formatMonto(data.vencido_ves, "VES")} · ` : ""}
          {data.deudas_vencidas_count ?? 0} deudas · {data.estudiantes_morosos_count ?? 0} morosos
        </Typography>
      </Box>

      <Box sx={CARD_SX}>
        <SectionLabel sx={{ mb: 0.75 }}>Recaudado del mes</SectionLabel>
        <Typography variant="h5" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "success.main" }}>
          {formatMonto(data.recaudado_mes_usd, "USD")}
        </Typography>
        {data.recaudado_mes_ves_centavos > 0 && (
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
            {formatMonto(data.recaudado_mes_ves, "VES")}
          </Typography>
        )}
      </Box>

      <Box sx={CARD_SX}>
        <SectionLabel sx={{ mb: 0.75 }}>Tasa BCV vigente</SectionLabel>
        <Typography variant="h6" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", lineHeight: 1.35 }}>
          {formatTasa(data.tasa_vigente?.tasa)}
        </Typography>
        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
          {data.tasa_vigente?.fecha_valor
            ? `Fecha valor: ${formatDate(data.tasa_vigente.fecha_valor)}`
            : "Sin tasa cargada"}
        </Typography>
      </Box>
    </Box>
  );
}
