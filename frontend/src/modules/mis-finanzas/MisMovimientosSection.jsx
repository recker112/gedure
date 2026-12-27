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
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

/**
 * Components
 */
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import { formatDateTime } from "../../components/utils/dates";
import { useCanAccess } from "../../hooks/auth/useCanAccess";

/**
 * Module
 */
import {
  DIRECCION_MOVIMIENTO_META,
  TIPO_MOVIMIENTO_LABELS,
  formatMonto,
} from "../finanzas/finanzasLabels";
import { useGetMisMovimientosQuery } from "./misFinanzasApi";
import TransferirPropioDialog from "./TransferirPropioDialog";

/**
 * Pestaña Monedero y movimientos propios con snapshot BCV y transferencia opcional.
 */
export default function MisMovimientosSection({ resumen }) {
  const can = useCanAccess();
  const puedeTransferir =
    Boolean(resumen?.permitir_transferencia_monedero) &&
    can({ permission: "mis-finanzas.monedero.transferir" });

  const [tipo, setTipo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [transfDlg, setTransfDlg] = useState({ open: false, openKey: 0 });

  const { data, isLoading, isError, error, refetch } = useGetMisMovimientosQuery({
    page,
    per_page: perPage,
    tipo: tipo || undefined,
    direccion: direccion || undefined,
  });

  const items = data?.items ?? [];

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
            gap: 1.5,
            flex: 1,
            maxWidth: { md: 460 },
          }}
        >
          <FormControl size="small" fullWidth>
            <InputLabel id="mis-mov-tipo-label">Tipo de movimiento</InputLabel>
            <Select
              labelId="mis-mov-tipo-label"
              label="Tipo de movimiento"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(TIPO_MOVIMIENTO_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="mis-mov-dir-label">Dirección</InputLabel>
            <Select
              labelId="mis-mov-dir-label"
              label="Dirección"
              value={direccion}
              onChange={(e) => {
                setDireccion(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">Todas</MenuItem>
              <MenuItem value="credito">Créditos (+)</MenuItem>
              <MenuItem value="debito">Débitos (-)</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {puedeTransferir && (
          <Button
            variant="contained"
            startIcon={<SwapHorizIcon />}
            disabled={(resumen?.saldo_centavos ?? 0) <= 0}
            onClick={() => setTransfDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            sx={{ alignSelf: { xs: "stretch", md: "center" }, flexShrink: 0 }}
          >
            Transferir saldo
          </Button>
        )}
      </Stack>

      {isLoading && <Skeleton variant="rounded" height={200} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title="Sin movimientos registrados"
          text="Aquí aparecerán las recargas, pagos y transferencias de tu monedero escolar."
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          <Stack spacing={1.25}>
            {items.map((mov) => {
              const dirMeta = DIRECCION_MOVIMIENTO_META[mov.direccion] ?? {
                label: mov.direccion,
                color: "default",
                sign: "",
              };

              return (
                <Box
                  key={mov.id}
                  sx={{
                    p: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1.5,
                    bgcolor: "background.surface",
                    minWidth: 0,
                  }}
                >
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{ justifyContent: "space-between" }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {TIPO_MOVIMIENTO_LABELS[mov.tipo] ?? mov.tipo}
                        </Typography>
                        <Chip size="small" label={dirMeta.label} color={dirMeta.color} variant="outlined" />
                      </Stack>
                      <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                        {mov.descripcion}
                      </Typography>
                      {mov.moneda_recibida && mov.monto_recibido && (
                        <Typography variant="caption" color="text.primary" sx={{ display: "block", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                          Recibido: {formatMonto(mov.monto_recibido, mov.moneda_recibida)}
                          {mov.tasa_bcv ? ` · Tasa BCV: Bs. ${mov.tasa_bcv} / USD` : ""}
                        </Typography>
                      )}
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", overflowWrap: "anywhere" }}>
                        {formatDateTime(mov.created_at)}
                        {mov.referencia ? ` · Ref: ${mov.referencia}` : ""}
                        {mov.deuda?.descripcion ? ` · Deuda: ${mov.deuda.descripcion}` : ""}
                        {mov.contraparte?.name ? ` · Contraparte: ${mov.contraparte.name}` : ""}
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          color: mov.direccion === "credito" ? "success.main" : "error.main",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {dirMeta.sign}{formatMonto(mov.monto, "USD")}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                        Saldo: {formatMonto(mov.saldo_posterior, "USD")}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              );
            })}
          </Stack>

          <PaginationBar
            meta={data?.meta}
            page={page}
            perPage={perPage}
            noun="movimientos"
            selectId="mis-movs-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
        </>
      )}

      <TransferirPropioDialog
        key={`transf-${transfDlg.openKey}`}
        open={transfDlg.open}
        saldoMonedero={resumen?.saldo ?? "0.00"}
        onClose={() => setTransfDlg((prev) => ({ ...prev, open: false }))}
      />
    </Stack>
  );
}
