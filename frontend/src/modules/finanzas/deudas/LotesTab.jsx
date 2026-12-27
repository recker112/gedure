/**
 * React
 */
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";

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
import AddIcon from "@mui/icons-material/Add";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useGetLotesDeudaQuery } from "../finanzasApi";
import {
  ESTADO_LOTE_META,
  ORIGEN_LOTE_LABELS,
  formatMesCorrespondiente,
  formatMonto,
} from "../finanzasLabels";
import LoteDeudaBanner from "./LoteDeudaBanner";
import LoteDeudaDialog from "./LoteDeudaDialog";
import LoteIncidenciasDialog from "./LoteIncidenciasDialog";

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

function formatCobroLote(lote) {
  const pagadas = lote.deudas_pagadas_count ?? 0;
  const abiertas = lote.deudas_abiertas_count ?? 0;
  const exoneradas = lote.deudas_exoneradas_count ?? 0;
  const total = pagadas + abiertas || lote.creadas || 0;
  const base = `${pagadas} / ${total} pagadas`;
  return exoneradas > 0 ? `${base} · ${exoneradas} exoner.` : base;
}

/**
 * Pestaña de lotes masivos (manuales y automáticos) con banner de progreso e incidencias.
 */
export default function LotesTab({ periodoId, periodos, defaultPeriodoId, onPeriodoChange }) {
  const can = useCanAccess();
  const canCreate = can({ permission: "finanzas.deuda.create" });

  const [estado, setEstado] = useState("");
  const [origen, setOrigen] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [activeLote, setActiveLote] = useState(null);
  const [loteDlg, setLoteDlg] = useState({ open: false, openKey: 0 });
  const [incDlg, setIncDlg] = useState({ open: false, openKey: 0, lote: null });

  const { data, isLoading, isError, error, refetch } = useGetLotesDeudaQuery({
    page,
    per_page: perPage,
    periodo_escolar_id: periodoId || undefined,
    estado: estado || undefined,
    origen: origen || undefined,
  });

  const items = data?.items ?? [];
  const loteEnCola = items.find((l) => l.estado === "pendiente" || l.estado === "procesando") ?? null;
  const bannerLote = activeLote && (activeLote.estado === "pendiente" || activeLote.estado === "procesando")
    ? activeLote
    : loteEnCola;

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
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" },
            gap: 1.5,
            flex: 1,
          }}
        >
          {periodos.length > 0 && (
            <FormControl size="small" fullWidth>
              <InputLabel id="lotes-periodo-filtro">Periodo escolar</InputLabel>
              <Select
                labelId="lotes-periodo-filtro"
                label="Periodo escolar"
                value={periodoId}
                onChange={(e) => { onPeriodoChange(e.target.value); setPage(1); }}
              >
                <MenuItem value="">Todos</MenuItem>
                {periodos.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          <FormControl size="small" fullWidth>
            <InputLabel id="lotes-estado-filtro">Estado</InputLabel>
            <Select
              labelId="lotes-estado-filtro"
              label="Estado"
              value={estado}
              onChange={(e) => { setEstado(e.target.value); setPage(1); }}
            >
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(ESTADO_LOTE_META).map(([v, m]) => <MenuItem key={v} value={v}>{m.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel id="lotes-origen-filtro">Origen</InputLabel>
            <Select
              labelId="lotes-origen-filtro"
              label="Origen"
              value={origen}
              onChange={(e) => { setOrigen(e.target.value); setPage(1); }}
            >
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(ORIGEN_LOTE_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>

        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setLoteDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            sx={{ alignSelf: { xs: "stretch", md: "center" }, flexShrink: 0 }}
          >
            Generar lote manual
          </Button>
        )}
      </Stack>

      {bannerLote && (
        <LoteDeudaBanner
          key={bannerLote.id}
          loteInicial={bannerLote}
          onFinished={() => { setActiveLote(null); refetch(); }}
        />
      )}

      {isLoading && <Skeleton variant="rounded" height={200} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title="Sin lotes registrados"
          text="Aquí aparecerán los lotes manuales y los generados automáticamente cada mes."
        />
      )}
      {!isLoading && !isError && items.length > 0 && (
        <>
          <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  <Box component="th" sx={TH_SX}>Lote</Box>
                  <Box component="th" sx={TH_SX}>Origen</Box>
                  <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Monto unit.</Box>
                  <Box component="th" sx={TH_SX}>Resultado</Box>
                  <Box component="th" sx={TH_SX}>Estado</Box>
                  <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acción</Box>
                </Box>
              </Box>
              <Box component="tbody">
                {items.map((lote) => {
                  const meta = ESTADO_LOTE_META[lote.estado] ?? { label: lote.estado, color: "default" };
                  const tieneIncidencias = (lote.detalle_incidencias?.length ?? 0) > 0 || Boolean(lote.error);
                  return (
                    <Box component="tr" key={lote.id}>
                      <Box component="td" sx={TD_SX}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{lote.descripcion}</Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                          {lote.mes_correspondiente ? `${formatMesCorrespondiente(lote.mes_correspondiente)} · ` : ""}
                          {lote.periodo?.nombre ?? "—"}
                        </Typography>
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" label={ORIGEN_LOTE_LABELS[lote.origen] ?? lote.origen} variant="outlined" />
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                        {formatMonto(lote.monto, lote.moneda)}
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                          {lote.creadas} creadas · {lote.omitidas} omitidas · {lote.fallidas} fallidas
                        </Typography>
                        {lote.creadas > 0 && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                            {formatCobroLote(lote)}
                          </Typography>
                        )}
                      </Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                      </Box>
                      <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                          {lote.creadas > 0 && (
                            <Button
                              size="small"
                              component={RouterLink}
                              to={`/gedure/finanzas?lote_id=${lote.id}&lote_nombre=${encodeURIComponent(lote.descripcion)}`}
                            >
                              Ver deudas
                            </Button>
                          )}
                          {tieneIncidencias && (
                            <Button size="small" onClick={() => setIncDlg((p) => ({ open: true, openKey: p.openKey + 1, lote }))}>
                              Incidencias
                            </Button>
                          )}
                          {!lote.creadas && !tieneIncidencias && "—"}
                        </Stack>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Box>

          <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
            {items.map((lote) => {
              const meta = ESTADO_LOTE_META[lote.estado] ?? { label: lote.estado, color: "default" };
              const tieneIncidencias = (lote.detalle_incidencias?.length ?? 0) > 0 || Boolean(lote.error);
              return (
                <Box key={lote.id} sx={CARD_SX}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{lote.descripcion}</Typography>
                      <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                    </Stack>
                    <Typography variant="caption" color="textSecondary">
                      {ORIGEN_LOTE_LABELS[lote.origen] ?? lote.origen} · {formatMonto(lote.monto, lote.moneda)}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {lote.creadas} creadas · {lote.omitidas} omitidas · {lote.fallidas} fallidas
                    </Typography>
                    {lote.creadas > 0 && (
                      <Typography variant="caption" color="textSecondary">
                        {formatCobroLote(lote)}
                      </Typography>
                    )}
                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                      {lote.creadas > 0 && (
                        <Button
                          size="small"
                          variant="outlined"
                          component={RouterLink}
                          to={`/gedure/finanzas?lote_id=${lote.id}&lote_nombre=${encodeURIComponent(lote.descripcion)}`}
                        >
                          Ver deudas
                        </Button>
                      )}
                      {tieneIncidencias && (
                        <Button size="small" variant="outlined" onClick={() => setIncDlg((p) => ({ open: true, openKey: p.openKey + 1, lote }))}>
                          Ver incidencias
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </Box>
              );
            })}
          </Stack>

          <PaginationBar
            meta={data?.meta}
            page={page}
            perPage={perPage}
            perPageOptions={[20, 50, 100]}
            noun="lotes"
            selectId="lotes-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => { setPerPage(next); setPage(1); }}
          />
        </>
      )}

      <LoteDeudaDialog
        key={`lote-${loteDlg.openKey}`}
        open={loteDlg.open}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        onClose={() => setLoteDlg((prev) => ({ ...prev, open: false }))}
        onEnqueued={(created) => { if (created) setActiveLote(created); refetch(); }}
      />

      <LoteIncidenciasDialog
        key={`inc-${incDlg.openKey}`}
        open={incDlg.open}
        lote={incDlg.lote}
        onClose={() => setIncDlg((prev) => ({ ...prev, open: false }))}
      />
    </Stack>
  );
}
