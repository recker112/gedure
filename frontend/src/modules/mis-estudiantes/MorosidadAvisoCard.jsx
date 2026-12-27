/**
 * React
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { useCanAccess } from "../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { formatMonto } from "../finanzas/finanzasLabels";

/**
 * Aviso de retención por morosidad reutilizado en Calificaciones y Boletas de `mis-estudiantes`.
 */
export default function MorosidadAvisoCard({ bloqueo }) {
  const can = useCanAccess();
  const canVerFinanzas = can({ permission: "mis-finanzas.cuenta.show" });

  if (!bloqueo?.bloqueada) return null;

  const conteo = bloqueo.deudas_vencidas_count ?? 0;
  const tieneUsd = (bloqueo.monto_vencido_usd_centavos ?? 0) > 0;
  const tieneVes = (bloqueo.monto_vencido_ves_centavos ?? 0) > 0;

  return (
    <Alert severity="warning">
      <AlertTitle>Acceso retenido por morosidad</AlertTitle>
      <Stack spacing={1.25}>
        <Typography variant="body2">
          {bloqueo.mensaje || "Presentas deudas vencidas. Ponte al día para consultar calificaciones y descargar boletas."}
        </Typography>

        {conteo > 0 && (
          <Typography variant="caption" color="textSecondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
            {conteo} {conteo === 1 ? "deuda vencida" : "deudas vencidas"}
            {tieneUsd || tieneVes ? " · Saldo vencido: " : ""}
            {tieneUsd ? formatMonto(bloqueo.monto_vencido_usd, "USD") : ""}
            {tieneUsd && tieneVes ? " + " : ""}
            {tieneVes ? formatMonto(bloqueo.monto_vencido_ves, "VES") : ""}
          </Typography>
        )}

        {canVerFinanzas && (
          <Stack direction="row">
            <Button
              component={RouterLink}
              to="/gedure/mis-finanzas"
              size="small"
              variant="outlined"
              color="warning"
            >
              Ir a Mis finanzas
            </Button>
          </Stack>
        )}
      </Stack>
    </Alert>
  );
}
