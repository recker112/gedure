import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { formatDateTime } from "../../../components/utils/dates";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { useGetSoporteReporteQuery, useGetSoporteReportesQuery } from "../api/comunicacionApi";
import {
  CATEGORIA_SOPORTE_META,
  ESTADO_SOPORTE_META,
  ORIGEN_SOPORTE_META,
} from "../comunicacionLabels";
import SoporteDetallePanel from "./SoporteDetallePanel";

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
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0 }}>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 } }}>
          Soporte y contacto
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Bandeja unificada de reportes internos del panel y mensajes recibidos desde /contactanos.
        </Typography>
      </Box>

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
          sx={{ minWidth: { md: 150 } }}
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
          sx={{ minWidth: { md: 140 } }}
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
          sx={{ minWidth: { md: 140 } }}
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
          <TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Código / Asunto</TableCell>
                  <TableCell>Remitente</TableCell>
                  <TableCell>Origen</TableCell>
                  <TableCell>Categoría</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell align="right">Ver</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const oMeta = ORIGEN_SOPORTE_META[item.origen] ?? { label: item.origen, color: "default" };
                  const cMeta = CATEGORIA_SOPORTE_META[item.categoria] ?? { label: item.categoria, color: "default" };
                  const eMeta = ESTADO_SOPORTE_META[item.estado] ?? { label: item.estado, color: "default" };
                  return (
                    <TableRow key={item.id} hover>
                      <TableCell sx={{ minWidth: 200 }}>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontWeight: 600 }}>
                          {item.codigo} · {formatDateTime(item.created_at)}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                          {item.asunto}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ minWidth: 150 }}>
                        <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                          {item.origen === "panel" ? item.user?.name ?? "—" : item.nombre_contacto}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {item.origen === "panel" ? item.user?.username : item.email_contacto}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={oMeta.label} color={oMeta.color} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={cMeta.label} color={cMeta.color} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={eMeta.label} color={eMeta.color} />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Ver detalle">
                          <IconButton size="small" aria-label={`Ver ${item.codigo}`} onClick={() => setSelected(item)}>
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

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

      <SoporteDetallePanel open={Boolean(activeReporte)} reporte={activeReporte} onClose={closePanel} />
    </Box>
  );
}
