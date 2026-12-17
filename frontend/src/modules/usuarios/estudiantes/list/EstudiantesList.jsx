/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Components
 */
import EmptyState from "../../../../components/ui/EmptyState";
import LoadError from "../../../../components/ui/LoadError";
import PaginationBar from "../../../../components/ui/PaginationBar";
import { useIsDesktop } from "../../../../hooks/theme/useIsDesktop";

/**
 * Module
 */
import { PER_PAGE_OPTIONS } from "../../personas/usuariosFilters";
import EstudiantesMobileList from "./EstudiantesMobileList";
import EstudiantesTable from "./EstudiantesTable";

function ListSkeleton({ isDesktop }) {
  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <Stack
          key={idx}
          direction="row"
          spacing={2}
          sx={{ py: 2, px: 1.5, alignItems: "center", borderBottom: 1, borderColor: "divider" }}
        >
          <Skeleton variant="circular" width={36} height={36} />
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width={isDesktop ? "35%" : "65%"} height={20} />
            <Skeleton width={isDesktop ? "20%" : "45%"} height={16} />
          </Box>
          {isDesktop && <Skeleton width={120} height={24} />}
          <Skeleton width={76} height={24} />
        </Stack>
      ))}
    </Box>
  );
}

/**
 * Contenedor del listado de estudiantes: carga, error, vacío, vista adaptativa
 * y paginación en servidor.
 */
export default function EstudiantesList({
  items = [],
  meta,
  selectedId,
  page,
  perPage,
  isLoading,
  isFetching,
  isError,
  filtered,
  onSelect,
  onRetry,
  onResetFilters,
  onPageChange,
  onPerPageChange,
}) {
  const isDesktop = useIsDesktop();

  if (isLoading) return <ListSkeleton isDesktop={isDesktop} />;

  if (isError && items.length === 0) {
    return (
      <LoadError
        title="No se pudo cargar el listado de estudiantes"
        text="Revisa tu conexión e inténtalo de nuevo."
        onRetry={onRetry}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={SchoolOutlinedIcon}
        title={filtered ? "Ningún estudiante coincide con los filtros" : "Aún no hay estudiantes registrados"}
        text={
          filtered
            ? "Prueba cambiando la búsqueda o limpiando los filtros activos."
            : "Cuando se registren estudiantes en el plantel aparecerán aquí."
        }
        action={
          filtered && (
            <Button variant="outlined" onClick={onResetFilters}>
              Limpiar filtros
            </Button>
          )
        }
      />
    );
  }

  return (
    <Box sx={{ opacity: isFetching ? 0.65 : 1, transition: "opacity 0.16s ease" }}>
      {isDesktop ? (
        <EstudiantesTable items={items} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <EstudiantesMobileList items={items} selectedId={selectedId} onSelect={onSelect} />
      )}

      <PaginationBar
        meta={meta}
        page={page}
        perPage={perPage}
        perPageOptions={PER_PAGE_OPTIONS}
        noun="estudiantes"
        selectId="estudiantes-per-page"
        onPageChange={onPageChange}
        onPerPageChange={onPerPageChange}
      />
    </Box>
  );
}
