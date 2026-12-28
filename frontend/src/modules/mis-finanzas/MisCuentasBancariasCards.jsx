/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import SectionLabel from "../../components/ui/SectionLabel";

/**
 * Module
 */
import { TIPO_CUENTA_LABELS } from "../finanzas/finanzasLabels";

const GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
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

function CopyFieldRow({ label, value, ariaLabel }) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(value);
      notify.success("Copiado al portapapeles");
    } catch {
      notify.warning("No se pudo copiar automáticamente.");
    }
  };

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", minWidth: 0 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600, overflowWrap: "anywhere" }}>
          {value}
        </Typography>
      </Box>
      <Tooltip title="Copiar">
        <IconButton size="small" aria-label={ariaLabel} onClick={handleCopy} sx={{ flexShrink: 0 }}>
          <ContentCopyOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

/**
 * Tarjetas con los datos bancarios activos del plantel y copia rápida al portapapeles.
 */
export default function MisCuentasBancariasCards({ cuentas = [], isLoading = false }) {
  if (isLoading) {
    return <Skeleton variant="rounded" height={116} />;
  }

  if (cuentas.length === 0) {
    return (
      <Alert severity="info">
        Aún no hay cuentas bancarias activas publicadas por el plantel.
      </Alert>
    );
  }

  return (
    <Box>
      <SectionLabel sx={{ mb: 1.25 }}>Datos bancarios del plantel</SectionLabel>
      <Box sx={GRID_SX}>
        {cuentas.map((cuenta) => (
          <Box key={cuenta.id} sx={CARD_SX}>
            <Stack spacing={1.25}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                  {cuenta.banco_codigo} · {cuenta.banco_nombre}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                  {cuenta.titular} · {cuenta.rif_titular}
                </Typography>
              </Box>

              {cuenta.acepta_transferencia && cuenta.numero_cuenta && (
                <Box sx={{ pt: 1, borderTop: 1, borderColor: "divider" }}>
                  <CopyFieldRow
                    label={`Transferencia (${TIPO_CUENTA_LABELS[cuenta.tipo_cuenta] ?? cuenta.tipo_cuenta ?? "Cuenta"})`}
                    value={cuenta.numero_cuenta}
                    ariaLabel={`Copiar cuenta ${cuenta.banco_nombre}`}
                  />
                </Box>
              )}

              {cuenta.acepta_pago_movil && (
                <Stack spacing={0.75} sx={{ pt: 1, borderTop: 1, borderColor: "divider" }}>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    Pago Móvil · Banco {cuenta.banco_codigo}
                  </Typography>
                  {cuenta.pago_movil_telefono && (
                    <CopyFieldRow
                      label="Teléfono"
                      value={cuenta.pago_movil_telefono}
                      ariaLabel={`Copiar teléfono Pago Móvil ${cuenta.banco_nombre}`}
                    />
                  )}
                  {cuenta.pago_movil_documento && (
                    <CopyFieldRow
                      label="RIF / Documento"
                      value={cuenta.pago_movil_documento}
                      ariaLabel={`Copiar documento Pago Móvil ${cuenta.banco_nombre}`}
                    />
                  )}
                </Stack>
              )}

              {cuenta.instrucciones && (
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={{ pt: 0.5, borderTop: 1, borderColor: "divider", overflowWrap: "anywhere" }}
                >
                  {cuenta.instrucciones}
                </Typography>
              )}
            </Stack>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
