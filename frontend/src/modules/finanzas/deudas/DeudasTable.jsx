/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { formatDate } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  ESTADO_DEUDA_META,
  TIPO_CONCEPTO_LABELS,
  formatMesCorrespondiente,
  formatMonto,
} from "../finanzasLabels";

const TH_SX = {
  fontSize: "11.5px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "text.secondary",
  borderBottom: 1,
  borderColor: "text.primary",
  px: 1.5,
  py: 1.25,
  whiteSpace: "nowrap",
  textAlign: "left",
};

const TD_SX = {
  px: 1.5,
  py: 1.4,
  borderBottom: 1,
  borderColor: "divider",
  verticalAlign: "middle",
};

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: 2,
  minWidth: 0,
};

function montoMostrado(row) {
  const esAbierta = row.estado === "pendiente" || row.estado === "parcial";
  return formatMonto(esAbierta ? row.saldo_pendiente : row.monto, row.moneda);
}

/**
 * Tabla editorial sin caja (escritorio) y tarjetas compactas (móvil) para deudas.
 */
export default function DeudasTable({ items, onSelect }) {
  return (
    <>
      <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
          <Box component="thead">
            <Box component="tr">
              <Box component="th" sx={TH_SX}>Estudiante / Responsable</Box>
              <Box component="th" sx={TH_SX}>Concepto</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Saldo / Monto</Box>
              <Box component="th" sx={TH_SX}>Vencimiento</Box>
              <Box component="th" sx={TH_SX}>Estado</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acción</Box>
            </Box>
          </Box>
          <Box component="tbody">
            {items.map((row) => {
              const meta = ESTADO_DEUDA_META[row.estado] ?? { label: row.estado, color: "default" };
              const subConcepto = row.mes_correspondiente
                ? `${TIPO_CONCEPTO_LABELS[row.tipo] ?? row.tipo} · ${formatMesCorrespondiente(row.mes_correspondiente)}`
                : `${TIPO_CONCEPTO_LABELS[row.tipo] ?? row.tipo}${row.periodo?.nombre ? ` · ${row.periodo.nombre}` : ""}`;

              return (
                <Box component="tr" key={row.id}>
                  <Box component="td" sx={TD_SX}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {row.estudiante?.nombre ?? "Cargo a representante"}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {row.estudiante?.cedula ? `${row.estudiante.cedula} · ` : ""}
                      {row.representante?.name ?? "—"}
                    </Typography>
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                      {row.descripcion}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {subConcepto}
                    </Typography>
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                      {montoMostrado(row)}
                    </Typography>
                    {row.equivalente_ves && row.saldo_pendiente_centavos > 0 && (
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                        ≈ {formatMonto(row.equivalente_ves, "VES")}
                      </Typography>
                    )}
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap" }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Typography variant="body2">{formatDate(row.fecha_vencimiento)}</Typography>
                      {row.vencida && <Chip size="small" label="Vencida" color="error" />}
                    </Stack>
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Button size="small" onClick={() => onSelect(row)}>
                      Ver detalle
                    </Button>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {items.map((row) => {
          const meta = ESTADO_DEUDA_META[row.estado] ?? { label: row.estado, color: "default" };

          return (
            <Box key={row.id} sx={CARD_SX}>
              <Stack spacing={1} sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {row.estudiante?.nombre ?? "Cargo a representante"}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                      {row.representante?.name ?? "—"}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                    <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                    {row.vencida && <Chip size="small" label="Vencida" color="error" />}
                  </Stack>
                </Stack>

                <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                  {row.descripcion}
                </Typography>

                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                      {montoMostrado(row)}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Vence: {formatDate(row.fecha_vencimiento)}
                    </Typography>
                  </Box>
                  <Button size="small" variant="outlined" onClick={() => onSelect(row)}>
                    Ver detalle
                  </Button>
                </Stack>
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </>
  );
}
