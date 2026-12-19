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
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SyncIcon from "@mui/icons-material/Sync";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDate } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  useGetTasasQuery,
  useSincronizarTasaMutation,
  useStoreTasaMutation,
} from "../finanzasApi";
import { ORIGEN_TASA_LABELS, formatTasa } from "../finanzasLabels";

const SURFACE_CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: { xs: 2.5, sm: 3 },
  minWidth: 0,
};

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
};

const TD_SX = {
  px: 1.5,
  py: 1.4,
  borderBottom: 1,
  borderColor: "divider",
  verticalAlign: "middle",
};

function todayLocalIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function TasaBcvSection() {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [tasa, setTasa] = useState("");
  const [fechaValor, setFechaValor] = useState(todayLocalIso);
  const [observacion, setObservacion] = useState("");

  const { data, isLoading, isError, refetch } = useGetTasasQuery({ page, per_page: perPage });
  const [sincronizarTasa, { isLoading: isSyncing }] = useSincronizarTasaMutation();
  const [storeTasa, { isLoading: isSaving }] = useStoreTasaMutation();

  const vigente = data?.vigente ?? null;
  const items = data?.items ?? [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await storeTasa({
      body: {
        tasa: tasa.trim(),
        fecha_valor: fechaValor,
        observacion: observacion.trim() || null,
      },
    });
    if (!res.error) {
      setTasa("");
      setObservacion("");
    }
  };

  if (isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={190} />
        <Skeleton variant="rounded" height={240} />
      </Stack>
    );
  }

  if (isError) {
    return <LoadError title="No se pudo cargar la tasa del BCV" onRetry={refetch} />;
  }

  return (
    <Stack spacing={3.5}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" },
          gap: 3,
        }}
      >
        <Box sx={SURFACE_CARD_SX}>
          <SectionLabel sx={{ mb: 1 }}>Tasa oficial vigente</SectionLabel>
          {vigente ? (
            <Stack spacing={1.25}>
              <Typography variant="h4" sx={{ fontFamily: "monospace", fontWeight: 700 }}>
                {formatTasa(vigente.tasa)}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", alignItems: "center", rowGap: 0.75 }}>
                <Chip size="small" color={vigente.origen === "manual" ? "warning" : "primary"} variant="outlined" label={ORIGEN_TASA_LABELS[vigente.origen] ?? vigente.origen} />
                <Typography variant="body2" color="textSecondary">
                  Fecha valor: {formatDate(vigente.fecha_valor)}
                </Typography>
              </Stack>
              {vigente.observacion && (
                <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                  {vigente.observacion}
                </Typography>
              )}
            </Stack>
          ) : (
            <Typography variant="body2" color="textSecondary">
              Todavía no hay ninguna tasa registrada. Sincroniza con el BCV o carga una manualmente.
            </Typography>
          )}
          <Button
            variant="contained"
            startIcon={<SyncIcon />}
            disabled={isSyncing}
            onClick={() => sincronizarTasa()}
            sx={{ mt: 2.5 }}
          >
            {isSyncing ? "Sincronizando..." : "Sincronizar con BCV"}
          </Button>
        </Box>

        <Box component="form" onSubmit={handleSubmit} sx={SURFACE_CARD_SX}>
          <SectionLabel sx={{ mb: 1.5 }}>Registrar tasa manual</SectionLabel>
          <Stack spacing={2}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
                gap: 2,
              }}
            >
              <TextField
                label="Tasa (Bs. por USD)"
                size="small"
                required
                placeholder="Ej. 54.3215"
                value={tasa}
                onChange={(e) => setTasa(e.target.value)}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />
              <TextField
                label="Fecha valor"
                type="date"
                size="small"
                required
                value={fechaValor}
                onChange={(e) => setFechaValor(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>
            <TextField
              label="Observación (opcional)"
              size="small"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
            <Box>
              <Button type="submit" variant="outlined" disabled={isSaving || !tasa.trim() || !fechaValor}>
                {isSaving ? "Guardando..." : "Guardar tasa"}
              </Button>
            </Box>
          </Stack>
        </Box>
      </Box>

      <Box>
        <SectionLabel sx={{ mb: 1 }}>Historial de tasas</SectionLabel>
        {items.length === 0 ? (
          <EmptyState title="Sin historial registrado" text="Las tasas sincronizadas o cargadas aparecerán aquí." />
        ) : (
          <>
            <Box sx={{ overflowX: "auto" }}>
              <Box component="table" aria-label="Historial de tasas BCV" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <Box component="thead">
                  <Box component="tr">
                    <Box component="th" sx={TH_SX}>Fecha valor</Box>
                    <Box component="th" sx={TH_SX}>Tasa (Bs. / USD)</Box>
                    <Box component="th" sx={TH_SX}>Origen</Box>
                    <Box component="th" sx={TH_SX}>Registrada por</Box>
                    <Box component="th" sx={TH_SX}>Observación</Box>
                  </Box>
                </Box>
                <Box component="tbody">
                  {items.map((row) => (
                    <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                      <Box component="td" sx={{ ...TD_SX, whiteSpace: "nowrap" }}>{formatDate(row.fecha_valor)}</Box>
                      <Box component="td" sx={{ ...TD_SX, fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}>{row.tasa}</Box>
                      <Box component="td" sx={TD_SX}>
                        <Chip size="small" variant="outlined" color={row.origen === "manual" ? "warning" : "default"} label={ORIGEN_TASA_LABELS[row.origen] ?? row.origen} />
                      </Box>
                      <Box component="td" sx={TD_SX}>{row.registrada_por?.name ?? "Sistema"}</Box>
                      <Box component="td" sx={{ ...TD_SX, color: "text.secondary", overflowWrap: "anywhere" }}>{row.observacion ?? "—"}</Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
            <PaginationBar
              meta={data?.meta}
              page={page}
              perPage={perPage}
              perPageOptions={[15, 25, 50]}
              noun="tasas"
              selectId="tasas-per-page"
              onPageChange={setPage}
              onPerPageChange={(next) => {
                setPerPage(next);
                setPage(1);
              }}
            />
          </>
        )}
      </Box>
    </Stack>
  );
}
