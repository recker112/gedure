/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TableRowsOutlinedIcon from "@mui/icons-material/TableRowsOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";

/**
 * Module
 */
import { useGetFilasImportacionQuery } from "../usuariosApi";
import { ESTADO_FILA_META, flattenRowErrors, formatRowSummary } from "./importarMeta";

const PER_PAGE_OPTIONS = [25, 50, 100];

const RESULTADO_LABELS = {
  usuario: "Cuenta",
  estudiante: "Estudiante",
  vinculo: "Vínculo",
};

function defaultFilterFor(estadoImportacion, resumen) {
  if (estadoImportacion === "completada") {
    if ((resumen?.fallidas ?? 0) > 0) return "fallida";
    if ((resumen?.con_error ?? 0) > 0) return "error";
    return "";
  }
  if ((resumen?.con_error ?? 0) > 0) return "error";
  return "";
}

function buildFilterOptions(estadoImportacion, resumen) {
  if (estadoImportacion === "completada") {
    return [
      { value: "", label: "Todas", count: resumen?.filas },
      { value: "aplicada", label: "Aplicadas", count: resumen?.aplicadas },
      { value: "fallida", label: "Fallidas", count: resumen?.fallidas },
      { value: "error", label: "Con error", count: resumen?.con_error },
    ];
  }

  return [
    { value: "", label: "Todas", count: resumen?.filas },
    { value: "error", label: "Con error", count: resumen?.con_error },
    { value: "valida", label: "Válidas", count: resumen?.validas },
  ];
}

function formatResultado(resultado) {
  if (!resultado || typeof resultado !== "object") return null;
  const entries = Object.entries(resultado)
    .filter(([, val]) => Boolean(val))
    .map(([key, val]) => `${RESULTADO_LABELS[key] ?? key}: ${val}`);
  return entries.length > 0 ? entries.join(" · ") : null;
}

function FilasSkeleton() {
  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {[0, 1, 2, 3].map((idx) => (
        <Stack
          key={idx}
          direction="row"
          spacing={2}
          sx={{ py: 1.75, px: 1.5, alignItems: "center", borderBottom: 1, borderColor: "divider" }}
        >
          <Skeleton width={40} height={20} />
          <Skeleton width="42%" height={20} />
          <Skeleton width={80} height={24} />
          <Skeleton width="30%" height={20} />
        </Stack>
      ))}
    </Box>
  );
}

/**
 * Tabla paginada de filas de una importación con filtros por estado, resumen
 * legible de cada fila y detalle de errores por campo.
 */
export default function ImportacionFilasTable({
  importacionId,
  tipo,
  estadoImportacion,
  resumen,
}) {
  const [estadoFiltro, setEstadoFiltro] = useState(() =>
    defaultFilterFor(estadoImportacion, resumen),
  );
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const { data, isLoading, isFetching, isError, refetch } = useGetFilasImportacionQuery({
    id: importacionId,
    estado: estadoFiltro || undefined,
    page,
    per_page: perPage,
  });

  const items = data?.items ?? [];
  const meta = data?.meta;
  const filterOptions = buildFilterOptions(estadoImportacion, resumen);

  const handleSelectFilter = (nextEstado) => {
    setEstadoFiltro(nextEstado);
    setPage(1);
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ mb: 2, alignItems: { sm: "center" }, justifyContent: "space-between" }}
      >
        <Typography variant="h6" component="h2" sx={{ fontSize: 17 }}>
          Detalle de filas
        </Typography>

        <Stack
          direction="row"
          spacing={0.75}
          role="group"
          aria-label="Filtrar filas por estado"
          sx={{ flexWrap: "wrap", rowGap: 0.75 }}
        >
          {filterOptions.map((opt) => {
            const active = estadoFiltro === opt.value;
            const label =
              typeof opt.count === "number" ? `${opt.label} (${opt.count})` : opt.label;
            return (
              <Chip
                key={opt.value || "todas"}
                label={label}
                size="small"
                clickable
                color={active ? "primary" : "default"}
                variant={active ? "filled" : "outlined"}
                aria-pressed={active}
                onClick={() => handleSelectFilter(opt.value)}
              />
            );
          })}
        </Stack>
      </Stack>

      {isLoading ? (
        <FilasSkeleton />
      ) : isError && items.length === 0 ? (
        <LoadError
          dense
          title="No se pudieron cargar las filas"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        <EmptyState
          dense
          icon={TableRowsOutlinedIcon}
          title="No hay filas en esta categoría"
          text={
            estadoFiltro
              ? "Prueba seleccionando otro filtro para ver el resto de las filas."
              : "No hay filas registradas en esta importación."
          }
        />
      ) : (
        <Box sx={{ opacity: isFetching ? 0.65 : 1, transition: "opacity 0.16s ease" }}>
          <Box sx={{ overflowX: "auto" }}>
            <Box
              component="table"
              aria-label="Filas de la importación"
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
                  py: 1.25,
                  borderBottom: 1,
                  borderColor: "divider",
                  verticalAlign: "top",
                },
              }}
            >
              <thead>
                <tr>
                  <th scope="col">Fila</th>
                  <th scope="col">Datos</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {items.map((fila) => {
                  const estadoMeta = ESTADO_FILA_META[fila.estado] ?? {
                    label: fila.estado,
                    color: "default",
                  };
                  const errors = flattenRowErrors(fila.errores);
                  const resultadoText = formatResultado(fila.resultado);

                  return (
                    <tr key={fila.id}>
                      <td>
                        <Typography
                          variant="body2"
                          sx={{ fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}
                        >
                          #{fila.numero}
                        </Typography>
                      </td>
                      <td>
                        <Typography variant="body2" sx={{ minWidth: 220 }}>
                          {formatRowSummary(tipo, fila.datos)}
                        </Typography>
                      </td>
                      <td>
                        <Chip
                          size="small"
                          label={estadoMeta.label}
                          color={estadoMeta.color}
                          variant="outlined"
                        />
                      </td>
                      <td>
                        {errors.length > 0 ? (
                          <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2 }}>
                            {errors.map((err, idx) => (
                              <Typography
                                key={`${err.campo}-${idx}`}
                                component="li"
                                variant="caption"
                                color="error"
                              >
                                {err.campo === "general" ? err.msg : `${err.campo}: ${err.msg}`}
                              </Typography>
                            ))}
                          </Stack>
                        ) : resultadoText ? (
                          <Typography variant="caption" color="textSecondary">
                            {resultadoText}
                          </Typography>
                        ) : (
                          <Typography variant="caption" color="textSecondary">
                            Sin observaciones
                          </Typography>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Box>
          </Box>

          <PaginationBar
            meta={meta}
            page={page}
            perPage={perPage}
            perPageOptions={PER_PAGE_OPTIONS}
            noun="filas"
            selectId="importacion-filas-per-page"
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
