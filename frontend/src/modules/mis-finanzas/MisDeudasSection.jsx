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
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import DateInput from "../../components/form/inputs/DateInput";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import { formatDate } from "../../components/utils/dates";
import { INVALID_DATE } from "../../components/utils/dayjs";

/**
 * Module
 */
import {
  ESTADO_DEUDA_META,
  TIPO_CONCEPTO_LABELS,
  formatMesCorrespondiente,
  formatMonto,
} from "../finanzas/finanzasLabels";
import { useGetMisDeudasQuery } from "./misFinanzasApi";
import PagarDeudaDialog from "./PagarDeudaDialog";

const CARD_SX = {
  p: 2,
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  minWidth: 0,
};

function DeudaCard({ deuda, esAbierta, saldoMonederoCentavos, onPagar }) {
  const estadoMeta = ESTADO_DEUDA_META[deuda.estado] ?? { label: deuda.estado, color: "default" };
  const mesLabel = deuda.mes_correspondiente ? formatMesCorrespondiente(deuda.mes_correspondiente) : null;

  return (
    <Box sx={CARD_SX}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
              {deuda.descripcion}
            </Typography>
            {esAbierta ? (
              <Chip
                size="small"
                label={deuda.vencida ? "Vencida" : "Por vencer"}
                color={deuda.vencida ? "error" : "info"}
                variant={deuda.vencida ? "filled" : "outlined"}
              />
            ) : (
              <Chip size="small" label={estadoMeta.label} color={estadoMeta.color} variant="outlined" />
            )}
            {esAbierta && deuda.estado === "parcial" && (
              <Chip size="small" label="Parcial" color="info" variant="outlined" />
            )}
          </Stack>

          <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5, overflowWrap: "anywhere" }}>
            {mesLabel ? `${mesLabel} · ` : `${TIPO_CONCEPTO_LABELS[deuda.tipo] ?? deuda.tipo} · `}
            {deuda.estudiante?.nombre ? `${deuda.estudiante.nombre} · ` : "Cargo familiar · "}
            Vence: {formatDate(deuda.fecha_vencimiento)}
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "row", sm: "column" }}
          spacing={0.75}
          sx={{ alignItems: { xs: "center", sm: "flex-end" }, justifyContent: "space-between", flexShrink: 0 }}
        >
          <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
            <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {formatMonto(esAbierta ? deuda.saldo_pendiente : deuda.monto, deuda.moneda)}
            </Typography>
            {esAbierta && deuda.equivalente_ves && (
              <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                ≈ {formatMonto(deuda.equivalente_ves, "VES")}
              </Typography>
            )}
          </Box>

          {esAbierta && (
            <Button
              size="small"
              variant="contained"
              disabled={saldoMonederoCentavos <= 0}
              onClick={() => onPagar(deuda)}
            >
              Pagar con monedero
            </Button>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}

function agruparPorEstudiante(items) {
  const map = new Map();
  for (const d of items) {
    const key = d.estudiante?.id ? `e-${d.estudiante.id}` : "general";
    if (!map.has(key)) {
      map.set(key, {
        key,
        titulo: d.estudiante?.nombre ?? "Cargos generales del representante",
        deudas: [],
      });
    }
    map.get(key).deudas.push(d);
  }
  return Array.from(map.values());
}

/**
 * Pestaña Deudas de `mis-finanzas`: separa Por pagar (orden cronológico antiguo → reciente)
 * del Historial, y agrupa por hijo cuando el representante tiene varios estudiantes.
 */
export default function MisDeudasSection({ resumen }) {
  const estudiantes = resumen?.estudiantes ?? [];
  const [vista, setVista] = useState("abiertas");
  const [estudianteId, setEstudianteId] = useState("");
  const [mes, setMes] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [pagarDlg, setPagarDlg] = useState({ open: false, openKey: 0, deuda: null });

  const { data, isLoading, isError, error, refetch } = useGetMisDeudasQuery({
    page,
    per_page: perPage,
    estado: vista,
    estudiante_id: estudianteId || undefined,
    mes_correspondiente: mes && mes !== INVALID_DATE ? mes : undefined,
  });

  const items = data?.items ?? [];
  const esAbierta = vista === "abiertas";
  const saldoCentavos = resumen?.saldo_centavos ?? 0;
  const agrupar = esAbierta && estudiantes.length > 1 && !estudianteId;

  const openPagar = (deuda) => {
    setPagarDlg((prev) => ({ open: true, openKey: prev.openKey + 1, deuda }));
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={vista}
          onChange={(_e, next) => {
            if (next) {
              setVista(next);
              setPage(1);
            }
          }}
          aria-label="Filtrar deudas por estado"
        >
          <ToggleButton value="abiertas">Por pagar</ToggleButton>
          <ToggleButton value="cerradas">Historial</ToggleButton>
        </ToggleButtonGroup>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: estudiantes.length > 1 ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)",
            },
            gap: 1.5,
            minWidth: { md: 360 },
          }}
        >
          {estudiantes.length > 1 && (
            <FormControl size="small" fullWidth>
              <InputLabel id="mis-deudas-est-label">Estudiante</InputLabel>
              <Select
                labelId="mis-deudas-est-label"
                label="Estudiante"
                value={estudianteId}
                onChange={(e) => {
                  setEstudianteId(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">Todos los estudiantes</MenuItem>
                {estudiantes.map((est) => (
                  <MenuItem key={est.id} value={String(est.id)}>{est.nombre}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <DateInput
            label="Mes"
            size="small"
            fullWidth
            month
            value={mes}
            onChange={(next) => {
              setMes(next);
              setPage(1);
            }}
          />
        </Box>
      </Stack>

      {isLoading && <Skeleton variant="rounded" height={200} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title={esAbierta ? "¡Estás al día!" : "Sin deudas en el historial"}
          text={
            esAbierta
              ? "No tienes deudas pendientes o vencidas por pagar con los filtros seleccionados."
              : "Aquí aparecerán tus mensualidades y cargos ya pagados, exonerados o anulados."
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          {agrupar ? (
            <Stack spacing={2.5}>
              {agruparPorEstudiante(items).map((grupo) => (
                <Stack key={grupo.key} spacing={1.25}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "text.secondary" }}>
                    {grupo.titulo}
                  </Typography>
                  {grupo.deudas.map((deuda) => (
                    <DeudaCard
                      key={deuda.id}
                      deuda={deuda}
                      esAbierta={esAbierta}
                      saldoMonederoCentavos={saldoCentavos}
                      onPagar={openPagar}
                    />
                  ))}
                </Stack>
              ))}
            </Stack>
          ) : (
            <Stack spacing={1.25}>
              {items.map((deuda) => (
                <DeudaCard
                  key={deuda.id}
                  deuda={deuda}
                  esAbierta={esAbierta}
                  saldoMonederoCentavos={saldoCentavos}
                  onPagar={openPagar}
                />
              ))}
            </Stack>
          )}

          <PaginationBar
            meta={data?.meta}
            page={page}
            perPage={perPage}
            noun="deudas"
            selectId="mis-deudas-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
        </>
      )}

      <PagarDeudaDialog
        key={`pagar-${pagarDlg.openKey}`}
        open={pagarDlg.open}
        deuda={pagarDlg.deuda}
        saldoMonedero={resumen?.saldo ?? "0.00"}
        saldoMonederoCentavos={saldoCentavos}
        onClose={() => setPagarDlg((prev) => ({ ...prev, open: false }))}
      />
    </Stack>
  );
}
