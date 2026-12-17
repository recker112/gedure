/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useNavigate } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

/**
 * Components
 */
import { moduleUrl } from "../../../apps/moduleUrl";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { useIsDesktop } from "../../../hooks/theme/useIsDesktop";

/**
 * Module
 */
import { useGetImportacionesQuery } from "../usuariosApi";
import { ESTADO_IMPORTACION_META, TIPO_BY_VALUE, formatImportDate } from "./importarMeta";

const PER_PAGE_OPTIONS = [15, 25, 50];

function formatHistorialResumen(item) {
  const { estado, resumen, error } = item;

  if (estado === "fallida" && error) return error;
  if (!resumen) return "—";

  if (estado === "completada") {
    const partes = [`${resumen.aplicadas ?? 0} aplicadas`];
    if ((resumen.fallidas ?? 0) > 0) partes.push(`${resumen.fallidas} fallidas`);
    if ((resumen.con_error ?? 0) > 0) partes.push(`${resumen.con_error} con error`);
    return partes.join(" · ");
  }

  if (typeof resumen.filas === "number") {
    const partes = [`${resumen.validas ?? 0}/${resumen.filas} válidas`];
    if ((resumen.con_error ?? 0) > 0) partes.push(`${resumen.con_error} con error`);
    return partes.join(" · ");
  }

  return "—";
}

function HistorialSkeleton({ isDesktop }) {
  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {[0, 1, 2, 3].map((idx) => (
        <Stack
          key={idx}
          direction="row"
          spacing={2}
          sx={{ py: 2, px: 1.5, alignItems: "center", borderBottom: 1, borderColor: "divider" }}
        >
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width={isDesktop ? "35%" : "65%"} height={20} />
            <Skeleton width={isDesktop ? "22%" : "45%"} height={16} />
          </Box>
          {isDesktop && <Skeleton width={110} height={20} />}
          {isDesktop && <Skeleton width={130} height={20} />}
          <Skeleton width={96} height={24} />
        </Stack>
      ))}
    </Box>
  );
}

/**
 * Historial paginado de importaciones masivas recientes. Cada fila navega al
 * detalle/asistente (`/gedure/usuarios/importar/:id`).
 */
export default function ImportacionesHistorial() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const { data, isLoading, isFetching, isError, refetch } = useGetImportacionesQuery({
    page,
    per_page: perPage,
  });

  const items = data?.items ?? [];
  const meta = data?.meta;

  const openImportacion = (item) => {
    navigate(moduleUrl("usuarios", { path: `importar/${item.id}` }));
  };

  return (
    <Box sx={{ mt: 4 }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{ mb: 2, alignItems: "baseline", justifyContent: "space-between" }}
      >
        <Typography variant="h6" component="h2" sx={{ fontSize: 18 }}>
          Historial de importaciones
        </Typography>
        {typeof meta?.total === "number" && (
          <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
            {meta.total === 1 ? "1 importación" : `${meta.total} importaciones`}
          </Typography>
        )}
      </Stack>

      {isLoading ? (
        <HistorialSkeleton isDesktop={isDesktop} />
      ) : isError && items.length === 0 ? (
        <LoadError
          title="No se pudo cargar el historial de importaciones"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={HistoryOutlinedIcon}
          title="Aún no hay importaciones"
          text="Cuando subas un archivo Excel o CSV aparecerá aquí con su estado y resumen."
        />
      ) : (
        <Box sx={{ opacity: isFetching ? 0.65 : 1, transition: "opacity 0.16s ease" }}>
          {isDesktop ? (
            <Box sx={{ overflowX: "auto" }}>
              <Box
                component="table"
                aria-label="Historial de importaciones"
                sx={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  "& th": {
                    px: 1.5,
                    py: 1.25,
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "text.secondary",
                    borderBottom: 1,
                    borderColor: "text.primary",
                    whiteSpace: "nowrap",
                  },
                  "& td": {
                    px: 1.5,
                    py: 1.5,
                    borderBottom: 1,
                    borderColor: "divider",
                    verticalAlign: "middle",
                  },
                }}
              >
                <thead>
                  <tr>
                    <th scope="col">Archivo</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Subido por</th>
                    <th scope="col">Resumen</th>
                    <th scope="col" style={{ textAlign: "right" }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const estadoMeta = ESTADO_IMPORTACION_META[item.estado] ?? {
                      label: item.estado,
                      color: "default",
                    };
                    const tipoLabel = TIPO_BY_VALUE[item.tipo]?.label ?? item.tipo;

                    return (
                      <Box
                        key={item.id}
                        component="tr"
                        onClick={() => openImportacion(item)}
                        sx={{
                          cursor: "pointer",
                          transition: "background-color 0.15s ease",
                          "&:hover": { bgcolor: "action.hover" },
                        }}
                      >
                        <td>
                          <ButtonBase
                            onClick={(event) => {
                              event.stopPropagation();
                              openImportacion(item);
                            }}
                            sx={{
                              textAlign: "left",
                              display: "block",
                              fontWeight: 600,
                              fontSize: 14,
                              color: "text.primary",
                            }}
                          >
                            {item.nombre_original}
                          </ButtonBase>
                        </td>
                        <td>
                          <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                            {tipoLabel}
                          </Typography>
                        </td>
                        <td>
                          <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                            {formatImportDate(item.created_at)}
                          </Typography>
                        </td>
                        <td>
                          <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                            {item.user?.name ?? "Sistema"}
                          </Typography>
                        </td>
                        <td>
                          <Typography
                            variant="body2"
                            color={item.estado === "fallida" ? "error" : "textSecondary"}
                            sx={{ maxWidth: 260 }}
                            noWrap
                          >
                            {formatHistorialResumen(item)}
                          </Typography>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <Chip
                            size="small"
                            label={estadoMeta.label}
                            color={estadoMeta.color}
                            variant="outlined"
                          />
                        </td>
                      </Box>
                    );
                  })}
                </tbody>
              </Box>
            </Box>
          ) : (
            <Stack spacing={1.25}>
              {items.map((item) => {
                const estadoMeta = ESTADO_IMPORTACION_META[item.estado] ?? {
                  label: item.estado,
                  color: "default",
                };
                const tipoLabel = TIPO_BY_VALUE[item.tipo]?.label ?? item.tipo;

                return (
                  <Box
                    key={item.id}
                    onClick={() => openImportacion(item)}
                    sx={{
                      p: 2,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1.5,
                      bgcolor: "background.paper",
                      cursor: "pointer",
                      "&:hover": { bgcolor: "action.hover" },
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                      <ButtonBase
                        onClick={(event) => {
                          event.stopPropagation();
                          openImportacion(item);
                        }}
                        sx={{ textAlign: "left", fontWeight: 600, fontSize: 14, color: "text.primary" }}
                      >
                        {item.nombre_original}
                      </ButtonBase>
                      <Chip
                        size="small"
                        label={estadoMeta.label}
                        color={estadoMeta.color}
                        variant="outlined"
                        sx={{ flexShrink: 0 }}
                      />
                    </Stack>

                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.75 }}>
                      {tipoLabel} · {formatImportDate(item.created_at)} · {item.user?.name ?? "Sistema"}
                    </Typography>

                    <Typography
                      variant="body2"
                      color={item.estado === "fallida" ? "error" : "textSecondary"}
                      sx={{ mt: 0.75 }}
                    >
                      {formatHistorialResumen(item)}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          )}

          <PaginationBar
            meta={meta}
            page={page}
            perPage={perPage}
            perPageOptions={PER_PAGE_OPTIONS}
            noun="importaciones"
            selectId="importaciones-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
        </Box>
      )}
    </Box>
  );
}
