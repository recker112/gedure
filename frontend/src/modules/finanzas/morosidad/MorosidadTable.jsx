/**
 * React
 */
import { Link as RouterLink } from "react-router-dom";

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
import { ESTADO_MOROSIDAD_META, formatMonto } from "../finanzasLabels";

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

function estadoKeyOf(row) {
  if (row.exencion_activa) return "exenta";
  if (row.bloqueada) return "retenida";
  return "al_dia";
}

function vigenciaLabel(exencion) {
  if (!exencion) return null;
  return exencion.hasta_fecha ? `Hasta ${formatDate(exencion.hasta_fecha)}` : "Sin fecha límite";
}

function deudasUrl(row, alcance) {
  if (alcance === "representante" && row.representante?.id) {
    return `/gedure/finanzas?representante_id=${row.representante.id}`;
  }
  return `/gedure/finanzas?estudiante_id=${row.estudiante_id}`;
}

/**
 * Tabla editorial sin caja (escritorio) y tarjetas compactas (móvil) para morosidad.
 */
export default function MorosidadTable({ items, alcance, canUpdate, onOtorgar, onRevocar }) {
  return (
    <>
      <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
          <Box component="thead">
            <Box component="tr">
              <Box component="th" sx={TH_SX}>Estudiante</Box>
              <Box component="th" sx={TH_SX}>Representante</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Deudas vencidas</Box>
              <Box component="th" sx={TH_SX}>Estado</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acciones</Box>
            </Box>
          </Box>
          <Box component="tbody">
            {items.map((row) => {
              const meta = ESTADO_MOROSIDAD_META[estadoKeyOf(row)];
              const vigencia = vigenciaLabel(row.exencion_activa);

              return (
                <Box component="tr" key={row.estudiante_id}>
                  <Box component="td" sx={TD_SX}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {row.nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {row.cedula}
                      {row.seccion ? ` · ${row.seccion}` : ""}
                    </Typography>
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Typography variant="body2">
                      {row.representante?.name ?? "Sin representante principal"}
                    </Typography>
                    {row.representante?.username && (
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                        {row.representante.username}
                      </Typography>
                    )}
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                      {row.deudas_vencidas_count} {row.deudas_vencidas_count === 1 ? "vencida" : "vencidas"}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                      {row.monto_vencido_usd_centavos > 0 ? formatMonto(row.monto_vencido_usd, "USD") : ""}
                      {row.monto_vencido_usd_centavos > 0 && row.monto_vencido_ves_centavos > 0 ? " + " : ""}
                      {row.monto_vencido_ves_centavos > 0 ? formatMonto(row.monto_vencido_ves, "VES") : ""}
                    </Typography>
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Stack spacing={0.25} sx={{ alignItems: "flex-start" }}>
                      <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                      {vigencia && (
                        <Typography variant="caption" color="textSecondary">
                          {vigencia}
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                      <Button
                        size="small"
                        component={RouterLink}
                        to={deudasUrl(row, alcance)}
                      >
                        Ver deudas
                      </Button>
                      {canUpdate && !row.exencion_activa && (
                        <Button size="small" variant="outlined" onClick={() => onOtorgar(row)}>
                          Otorgar exención
                        </Button>
                      )}
                      {canUpdate && row.exencion_activa && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="warning"
                          onClick={() => onRevocar(row)}
                        >
                          Revocar exención
                        </Button>
                      )}
                    </Stack>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {items.map((row) => {
          const meta = ESTADO_MOROSIDAD_META[estadoKeyOf(row)];
          const vigencia = vigenciaLabel(row.exencion_activa);

          return (
            <Box key={row.estudiante_id} sx={CARD_SX}>
              <Stack spacing={1} sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {row.nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {row.cedula}
                      {row.seccion ? ` · ${row.seccion}` : ""}
                    </Typography>
                  </Box>
                  <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                </Stack>

                <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                  {row.representante?.name ?? "Sin representante principal"} ·{" "}
                  {row.deudas_vencidas_count} {row.deudas_vencidas_count === 1 ? "vencida" : "vencidas"} ·{" "}
                  {row.monto_vencido_usd_centavos > 0 ? formatMonto(row.monto_vencido_usd, "USD") : ""}
                  {row.monto_vencido_usd_centavos > 0 && row.monto_vencido_ves_centavos > 0 ? " + " : ""}
                  {row.monto_vencido_ves_centavos > 0 ? formatMonto(row.monto_vencido_ves, "VES") : ""}
                </Typography>

                {vigencia && (
                  <Typography variant="caption" color="textSecondary">
                    Exención: {vigencia}
                  </Typography>
                )}

                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                  <Button
                    size="small"
                    component={RouterLink}
                    to={deudasUrl(row, alcance)}
                  >
                    Ver deudas
                  </Button>
                  {canUpdate && !row.exencion_activa && (
                    <Button size="small" variant="outlined" onClick={() => onOtorgar(row)}>
                      Otorgar exención
                    </Button>
                  )}
                  {canUpdate && row.exencion_activa && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() => onRevocar(row)}
                    >
                      Revocar exención
                    </Button>
                  )}
                </Stack>
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </>
  );
}
