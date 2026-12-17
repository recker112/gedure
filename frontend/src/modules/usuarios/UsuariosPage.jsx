/**
 * React Router
 */
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import SectionLabel from "../../components/ui/SectionLabel";
import useTitleHook from "../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetUsuariosQuery } from "./usuariosApi";
import { useAccessCatalog } from "./hooks/useAccessCatalog";
import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  readSelectedUsuarioId,
  readUsuariosFilters,
  toUsuariosQueryArgs,
  toUsuariosSearchParams,
} from "./usuariosFilters";
import UsuariosToolbar from "./components/UsuariosToolbar";
import UsuariosList from "./components/UsuariosList";
import UsuarioPanel from "./components/UsuarioPanel";

/**
 * Pantalla principal del módulo Usuarios (`/gedure/usuarios`): listado
 * paginado en servidor con filtros en la URL y ficha lateral de lectura (`?id=`).
 */
export default function UsuariosPage() {
  useTitleHook("Personas");
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = readUsuariosFilters(searchParams);
  const selectedId = readSelectedUsuarioId(searchParams);

  const catalog = useAccessCatalog();
  const { data, isLoading, isFetching, isError, refetch } = useGetUsuariosQuery(toUsuariosQueryArgs(filters));

  const items = data?.items ?? [];
  const meta = data?.meta;
  const initialUser = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;

  const updateFilters = (patch) => {
    const nextFilters = { ...filters, ...patch };
    setSearchParams(toUsuariosSearchParams(nextFilters, searchParams), { replace: true });
  };

  const resetFilters = () => {
    setSearchParams(toUsuariosSearchParams(DEFAULT_FILTERS, searchParams), { replace: true });
  };

  const openPanel = (usuario) => {
    const next = new URLSearchParams(searchParams);
    next.set("id", String(usuario.id));
    setSearchParams(next, { replace: true });
  };

  const closePanel = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("id");
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Usuarios</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Personas
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Consulta las cuentas registradas, sus roles, permisos efectivos y el historial de actividad.
          </Typography>
        </Box>

        {typeof meta?.total === "number" && (
          <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
            {meta.total === 1 ? "1 cuenta" : `${meta.total} cuentas`}
          </Typography>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <UsuariosToolbar
        filters={filters}
        roles={catalog.roles}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      <UsuariosList
        items={items}
        meta={meta}
        rolesByName={catalog.rolesByName}
        selectedId={selectedId}
        page={filters.page}
        perPage={filters.perPage}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        filtered={hasActiveFilters(filters)}
        onSelect={openPanel}
        onRetry={refetch}
        onResetFilters={resetFilters}
        onPageChange={(page) => updateFilters({ page })}
        onPerPageChange={(perPage) => updateFilters({ perPage, page: 1 })}
      />

      <UsuarioPanel
        selectedId={selectedId}
        initialUser={initialUser}
        catalog={catalog}
        onClose={closePanel}
      />
    </Box>
  );
}
