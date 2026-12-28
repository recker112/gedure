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
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import PaginationBar from "../../../components/ui/PaginationBar";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDate, formatDateTime } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

const TITLE_ID = "monedero-detalle-panel-title";

/**
 * Module
 */
import { useGetMonederoDetalleQuery } from "../finanzasApi";
import {
  DIRECCION_MOVIMIENTO_META,
  TIPO_MOVIMIENTO_LABELS,
  formatMonto,
  formatTasa,
} from "../finanzasLabels";
import AjusteMonederoForm from "./AjusteMonederoForm";

const SUMMARY_SX = {
  p: 2,
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
};

/**
 * Diálogo de detalle de monedero con libro mayor inmutable y snapshot BCV de cada recarga.
 */
function MonederoDetalleBody({ open, userId, onClose, onTransferFrom }) {
  const can = useCanAccess();
  const canAjustar = can({ permission: "finanzas.monedero.update" });
  const canTransferir = can({ permission: "finanzas.monedero.transferir" });

  const [tipo, setTipo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [showAjuste, setShowAjuste] = useState(false);

  const { data, isLoading, isError } = useGetMonederoDetalleQuery(
    {
      userId,
      page,
      per_page: perPage,
      tipo: tipo || undefined,
      direccion: direccion || undefined,
    },
    { skip: !open || !userId },
  );

  const cuenta = data?.cuenta ?? null;
  const tasaVigente = data?.tasa_vigente ?? null;
  const movimientos = data?.movimientos ?? [];

  const handleTransferClick = () => {
    if (!cuenta) return;
    onTransferFrom?.(cuenta);
  };

  return (
    <>
      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        {isLoading && (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={160} />
          </Stack>
        )}

        {isError && (
          <Alert severity="error">No se pudo cargar el detalle del monedero.</Alert>
        )}

        {!isLoading && cuenta && (
          <Stack spacing={2.5}>
            <Box sx={SUMMARY_SX}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                    {cuenta.name}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                    {cuenta.username}
                    {cuenta.email ? ` · ${cuenta.email}` : ""}
                  </Typography>
                </Box>

                <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    Saldo disponible (USD)
                  </Typography>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 700,
                      color: cuenta.saldo_centavos > 0 ? "success.main" : "text.primary",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatMonto(cuenta.saldo, "USD")}
                  </Typography>
                  {cuenta.equivalente_ves && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                      ≈ {formatMonto(cuenta.equivalente_ves, "VES")}
                    </Typography>
                  )}
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    {formatTasa(tasaVigente?.tasa)}
                    {tasaVigente?.fecha_valor ? ` (${formatDate(tasaVigente.fecha_valor)})` : ""}
                  </Typography>
                </Box>
              </Stack>
            </Box>

            {(canAjustar || canTransferir) && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                {canAjustar && (
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => setShowAjuste((prev) => !prev)}
                  >
                    {showAjuste ? "Ocultar ajuste" : "Ajuste manual"}
                  </Button>
                )}
                {canTransferir && (
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={cuenta.saldo_centavos <= 0}
                    onClick={handleTransferClick}
                  >
                    Transferir desde esta cuenta
                  </Button>
                )}
              </Stack>
            )}

            {showAjuste && (
              <AjusteMonederoForm
                userId={userId}
                onDone={() => setShowAjuste(false)}
                onCancel={() => setShowAjuste(false)}
              />
            )}

            <Divider />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
                gap: 1.5,
              }}
            >
              <FormControl size="small" fullWidth>
                <InputLabel id="mov-tipo-label">Tipo de movimiento</InputLabel>
                <Select
                  labelId="mov-tipo-label"
                  label="Tipo de movimiento"
                  value={tipo}
                  onChange={(e) => { setTipo(e.target.value); setPage(1); }}
                >
                  <MenuItem value="">Todos</MenuItem>
                  {Object.entries(TIPO_MOVIMIENTO_LABELS).map(([value, label]) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth>
                <InputLabel id="mov-dir-label">Dirección</InputLabel>
                <Select
                  labelId="mov-dir-label"
                  label="Dirección"
                  value={direccion}
                  onChange={(e) => { setDireccion(e.target.value); setPage(1); }}
                >
                  <MenuItem value="">Todas</MenuItem>
                  <MenuItem value="credito">Créditos (+)</MenuItem>
                  <MenuItem value="debito">Débitos (-)</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {movimientos.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                No hay movimientos registrados con los filtros seleccionados.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {movimientos.map((mov) => {
                  const dirMeta = DIRECCION_MOVIMIENTO_META[mov.direccion] ?? { label: mov.direccion, color: "default", sign: "" };
                  return (
                    <Box
                      key={mov.id}
                      sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface" }}
                    >
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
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
                            {mov.registrado_por?.name ? ` · ${mov.registrado_por.name}` : ""}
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
            )}

            <PaginationBar
              meta={data?.meta}
              page={page}
              perPage={perPage}
              noun="movimientos"
              selectId="monedero-movs-per-page"
              onPageChange={setPage}
              onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
            />
          </Stack>
        )}
      </Box>
      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        <Button onClick={onClose}>Cerrar</Button>
      </Stack>
    </>
  );
}

export default function MonederoDetalleDialog({ open, openKey = 0, userId, onClose, onTransferFrom }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={640}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          py: 2,
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Typography id={TITLE_ID} variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
          Movimientos del monedero
        </Typography>
        <IconButton onClick={onClose} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <MonederoDetalleBody
        key={openKey}
        open={open}
        userId={userId}
        onClose={onClose}
        onTransferFrom={onTransferFrom}
      />
    </ResponsivePanel>
  );
}
