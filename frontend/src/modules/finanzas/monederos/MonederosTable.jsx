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
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import { formatMonto } from "../finanzasLabels";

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

/**
 * Tabla editorial sin caja (escritorio) y tarjetas compactas (móvil) para cuentas de monedero.
 */
export default function MonederosTable({ items, onSelect }) {
  return (
    <>
      <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
          <Box component="thead">
            <Box component="tr">
              <Box component="th" sx={TH_SX}>Cuenta</Box>
              <Box component="th" sx={TH_SX}>Roles</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Saldo (USD)</Box>
              <Box component="th" sx={TH_SX}>Último movimiento</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acción</Box>
            </Box>
          </Box>
          <Box component="tbody">
            {items.map((row) => (
              <Box component="tr" key={row.user_id}>
                <Box component="td" sx={TD_SX}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {row.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    {row.username}
                    {row.email ? ` · ${row.email}` : ""}
                  </Typography>
                </Box>
                <Box component="td" sx={TD_SX}>
                  <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                    {(row.roles ?? []).length > 0 ? (
                      row.roles.map((rol) => (
                        <Chip key={rol} size="small" label={rol} variant="outlined" />
                      ))
                    ) : (
                      <Typography variant="caption" color="textSecondary">—</Typography>
                    )}
                  </Stack>
                </Box>
                <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: row.saldo_centavos > 0 ? 700 : 400,
                      color: row.saldo_centavos > 0 ? "success.main" : "text.primary",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatMonto(row.saldo, "USD")}
                  </Typography>
                </Box>
                <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap" }}>
                  <Typography variant="caption" color="textSecondary">
                    {formatDateTime(row.monedero_actualizado_at)}
                  </Typography>
                </Box>
                <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                  <Button size="small" onClick={() => onSelect(row)}>
                    Ver movimientos
                  </Button>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {items.map((row) => (
          <Box key={row.user_id} sx={CARD_SX}>
            <Stack spacing={1} sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {row.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                    {row.username}
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: row.saldo_centavos > 0 ? 700 : 500,
                    color: row.saldo_centavos > 0 ? "success.main" : "text.primary",
                    fontVariantNumeric: "tabular-nums",
                    flexShrink: 0,
                  }}
                >
                  {formatMonto(row.saldo, "USD")}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="caption" color="textSecondary">
                  {formatDateTime(row.monedero_actualizado_at)}
                </Typography>
                <Button size="small" variant="outlined" onClick={() => onSelect(row)}>
                  Ver movimientos
                </Button>
              </Stack>
            </Stack>
          </Box>
        ))}
      </Stack>
    </>
  );
}
