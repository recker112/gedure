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
import ImportacionesMobileList from "./ImportacionesMobileList";
import ImportacionesTable from "./ImportacionesTable";

const PER_PAGE_OPTIONS = [15, 25, 50];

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
            <ImportacionesTable items={items} onOpen={openImportacion} />
          ) : (
            <ImportacionesMobileList items={items} onOpen={openImportacion} />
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
