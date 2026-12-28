import { useState } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDateTime } from "../../../components/utils/dates";
import { useGetComunicadoLecturasQuery } from "../api/comunicacionApi";

const TITLE_ID = "comunicado-lecturas-titulo";

function LecturasContent({ comunicado, onClose }) {
  const [estado, setEstado] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);

  const { data, isLoading, isError, refetch } = useGetComunicadoLecturasQuery(
    { id: comunicado.id, page, per_page: perPage, estado, search: search.trim() },
    { skip: !comunicado?.id },
  );

  const items = data?.data ?? [];
  const meta = data?.meta;
  const total = comunicado.total_destinatarios || 0;
  const leidos = comunicado.leidos_count || 0;
  const pct = total > 0 ? Math.min(100, Math.round((leidos / total) * 100)) : 0;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box
        sx={{
          px: 3,
          pt: 2.5,
          pb: 2,
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id={TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25 }}>
              Seguimiento de lecturas
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25, overflowWrap: "anywhere" }}>
              {comunicado.titulo}
            </Typography>
          </Box>
          <IconButton size="small" aria-label="Cerrar panel" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          overflowY: "auto",
          scrollbarGutter: "stable",
          p: 3,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Box sx={{ p: 2, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface" }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", mb: 1 }}>
            <Typography variant="body2">
              <strong>{leidos}</strong> / {total} leídos
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {pct}%
            </Typography>
          </Stack>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4 }} />
        </Box>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField
            size="small"
            label="Buscar destinatario"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            fullWidth
          />
          <TextField
            select
            size="small"
            label="Estado"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: { xs: "100%", sm: 160 } }}
          >
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="leido">Leídos</MenuItem>
            <MenuItem value="pendiente">Pendientes</MenuItem>
          </TextField>
        </Stack>

        {isLoading ? (
          <Stack spacing={1}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={42} />
            ))}
          </Stack>
        ) : isError ? (
          <LoadError message="No pudimos cargar las lecturas." onRetry={refetch} />
        ) : items.length === 0 ? (
          <Typography variant="body2" color="textSecondary" sx={{ py: 3, textAlign: "center" }}>
            No hay registros para este filtro.
          </Typography>
        ) : (
          <>
            <Box sx={{ overflowX: "auto" }}>
              <Box
                component="table"
                aria-label="Listado de lecturas"
                sx={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  "& th": {
                    px: 1.5,
                    py: 1.25,
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "text.secondary",
                    borderBottom: 1,
                    borderColor: "text.primary",
                    whiteSpace: "nowrap",
                  },
                  "& td": {
                    px: 1.5,
                    py: 1.4,
                    borderBottom: 1,
                    borderColor: "divider",
                    verticalAlign: "middle",
                  },
                  "& tbody tr:hover": {
                    bgcolor: "action.hover",
                  },
                }}
              >
                <thead>
                  <tr>
                    <th scope="col">Destinatario</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Leído</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id}>
                      <td style={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>
                          {row.user?.name ?? "—"}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                          {row.user?.username}
                        </Typography>
                      </td>
                      <td>
                        <Chip
                          size="small"
                          label={row.leido_at ? "Leído" : "Pendiente"}
                          color={row.leido_at ? "success" : "default"}
                          variant={row.leido_at ? "filled" : "outlined"}
                        />
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <Typography variant="caption" color="textSecondary">
                          {row.leido_at ? formatDateTime(row.leido_at) : "—"}
                        </Typography>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Box>
            </Box>

            {meta && (
              <PaginationBar
                meta={meta}
                page={page}
                perPage={perPage}
                perPageOptions={[10, 20, 50]}
                noun="destinatarios"
                selectId="comunicado-lecturas-per-page"
                onPageChange={setPage}
                onPerPageChange={(n) => {
                  setPerPage(n);
                  setPage(1);
                }}
              />
            )}
          </>
        )}
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          px: 3,
          py: 1.75,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          justifyContent: "flex-end",
          flexShrink: 0,
        }}
      >
        <Button type="button" color="inherit" onClick={onClose}>
          Cerrar
        </Button>
      </Stack>
    </Box>
  );
}

export default function ComunicadoLecturasPanel({ open, comunicado, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={560}>
      {comunicado ? <LecturasContent key={comunicado.id} comunicado={comunicado} onClose={onClose} /> : null}
    </ResponsivePanel>
  );
}
