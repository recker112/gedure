import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { useGetSoporteReporteQuery, useGetSoporteReportesQuery } from "../api/comunicacionApi";
import {
  CATEGORIA_SOPORTE_META,
  ESTADO_SOPORTE_META,
  ORIGEN_SOPORTE_META,
} from "../comunicacionLabels";
import SoporteDetallePanel from "./SoporteDetallePanel";
import SoporteTable from "./SoporteTable";

export default function SoportePage() {
  useTitleHook("Soporte y contacto");
  const [searchParams, setSearchParams] = useSearchParams();
  const queryId = Number(searchParams.get("reporte") ?? 0);

  const [search, setSearch] = useState("");
  const [origen, setOrigen] = useState("");
  const [categoria, setCategoria] = useState("");
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [selected, setSelected] = useState(null);

  const { data, isLoading, isError, refetch } = useGetSoporteReportesQuery({
    page,
    per_page: perPage,
    search: search.trim(),
    origen,
    categoria,
    estado,
  });

  const { data: linkedData } = useGetSoporteReporteQuery(queryId, {
    skip: !Number.isInteger(queryId) || queryId <= 0 || Boolean(selected),
  });

  const items = data?.data ?? [];
  const meta = data?.meta;
  const activeReporte = selected ?? (queryId > 0 ? linkedData?.data ?? null : null);

  const closePanel = () => {
    setSelected(null);
    if (searchParams.has("reporte")) {
      const next = new URLSearchParams(searchParams);
      next.delete("reporte");
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Comunicación</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Soporte y contacto
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Bandeja unificada de reportes internos del panel y mensajes recibidos desde /contactanos.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          <TextField
            size="small"
            label="Buscar por código, asunto o remitente"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            sx={{ flex: 1 }}
          />
          <TextField
            select
            size="small"
            label="Origen"
            value={origen}
            onChange={(e) => {
              setOrigen(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 150 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ORIGEN_SOPORTE_META).map(([v, m]) => (
              <MenuItem key={v} value={v}>{m.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Categoría"
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 140 } }}
          >
            <MenuItem value="">Todas</MenuItem>
            {Object.entries(CATEGORIA_SOPORTE_META).map(([v, m]) => (
              <MenuItem key={v} value={v}>{m.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Estado"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", md: 140 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_SOPORTE_META).map(([v, m]) => (
              <MenuItem key={v} value={v}>{m.label}</MenuItem>
            ))}
          </TextField>
        </Stack>

        {isLoading ? (
          <Stack spacing={1.25}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={54} variant="rounded" />
            ))}
          </Stack>
        ) : isError ? (
          <LoadError message="No pudimos cargar la bandeja de soporte." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState title="Sin reportes" text="No hay reportes ni mensajes de contacto para este filtro." />
        ) : (
          <>
            <SoporteTable items={items} onSelect={setSelected} />

            {meta && (
              <PaginationBar
                meta={meta}
                page={page}
                perPage={perPage}
                perPageOptions={[15, 30, 50]}
                noun="reportes"
                selectId="soporte-per-page"
                onPageChange={setPage}
                onPerPageChange={(n) => {
                  setPerPage(n);
                  setPage(1);
                }}
              />
            )}
          </>
        )}
      </Stack>

      <SoporteDetallePanel open={Boolean(activeReporte)} reporte={activeReporte} onClose={closePanel} />
    </Box>
  );
}
