/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useSearchParams } from "react-router-dom";

/**
 * Redux
 */
import { useSelector } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { useSessionUser } from "../../../hooks/auth/useSessionUser";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetUsuariosQuery } from "../usuariosApi";
import { useAccessCatalog } from "../permisos/useAccessCatalog";
import { BULK_MAX, bulkLockReason } from "../userRules";
import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  readSelectedUsuarioId,
  readUsuariosFilters,
  toUsuariosQueryArgs,
  toUsuariosSearchParams,
} from "./usuariosFilters";
import BulkRolesBar from "./bulk/BulkRolesBar";
import BulkRolesDialog from "./bulk/BulkRolesDialog";
import NuevoUsuarioPanel from "./NuevoUsuarioPanel";
import UsuariosToolbar from "./list/UsuariosToolbar";
import UsuariosList from "./list/UsuariosList";
import UsuarioPanel from "./panel/UsuarioPanel";

/**
 * Pantalla principal del módulo Usuarios (`/gedure/usuarios`): listado
 * paginado en servidor con filtros en la URL, alta, asignación de roles en
 * bloque y ficha lateral editable (`?id=`).
 */
export default function UsuariosPage() {
  useTitleHook("Personas");
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkFailures, setBulkFailures] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);

  const { id: actorId } = useSessionUser();
  const actorIsOwner = useSelector((state) => state.auth.isOwner);
  const can = useCanAccess();
  const canCreate = can({ permission: "usuarios.usuario.create" });
  const canBulkRoles = can({ permission: "usuarios.rol.update" });

  const filters = readUsuariosFilters(searchParams);
  const selectedId = readSelectedUsuarioId(searchParams);

  const catalog = useAccessCatalog();
  const { data, isLoading, isFetching, isError, refetch } = useGetUsuariosQuery(toUsuariosQueryArgs(filters));

  const items = data?.items ?? [];
  const meta = data?.meta;
  const initialUser = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;

  const actor = { actorId, actorIsOwner };
  const lockReason = (usuario) => bulkLockReason(actor, usuario);
  const eligibleIds = items.filter((u) => !lockReason(u)).map((u) => u.id);
  const visibleIdsSet = new Set(eligibleIds);
  const activeSelectedIds = selectedIds.filter((id) => visibleIdsSet.has(id));
  const selectedSet = new Set(activeSelectedIds);
  const usersById = Object.fromEntries(items.map((u) => [u.id, u]));

  const selection = {
    enabled: canBulkRoles,
    eligibleCount: eligibleIds.length,
    allSelected: eligibleIds.length > 0 && activeSelectedIds.length === eligibleIds.length,
    someSelected: activeSelectedIds.length > 0,
    isSelected: (id) => selectedSet.has(id),
    lockReason,
    onToggle: (id) => {
      setBulkFailures([]);
      setSelectedIds((prev) => {
        if (prev.includes(id)) return prev.filter((item) => item !== id);
        if (prev.length >= BULK_MAX) return prev;
        return [...prev, id];
      });
    },
    onToggleAll: () => {
      setBulkFailures([]);
      setSelectedIds((prev) => {
        const allIn = eligibleIds.every((id) => prev.includes(id));
        return allIn ? [] : eligibleIds.slice(0, BULK_MAX);
      });
    },
  };

  const updateFilters = (patch) => {
    const nextFilters = { ...filters, ...patch };
    setSelectedIds([]);
    setBulkFailures([]);
    setSearchParams(toUsuariosSearchParams(nextFilters, searchParams), { replace: true });
  };

  const resetFilters = () => {
    setSelectedIds([]);
    setBulkFailures([]);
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

  const handleBulkComplete = (failed) => {
    setBulkOpen(false);
    if (failed.length > 0) {
      setSelectedIds(failed.map((f) => f.id));
      setBulkFailures(failed);
    } else {
      setSelectedIds([]);
      setBulkFailures([]);
    }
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
            Consulta y administra las cuentas registradas, sus roles, permisos y actividad.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", justifyContent: { xs: "space-between", sm: "flex-end" }, flexShrink: 0 }}
        >
          {typeof meta?.total === "number" && (
            <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
              {meta.total === 1 ? "1 cuenta" : `${meta.total} cuentas`}
            </Typography>
          )}
          {canCreate && (
            <Button
              variant="contained"
              size="small"
              data-tour="usuarios-nuevo"
              startIcon={<PersonAddAlt1OutlinedIcon />}
              onClick={() => setCreateOpen(true)}
            >
              Nuevo usuario
            </Button>
          )}
        </Stack>
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Box data-tour="usuarios-filtros">
        <UsuariosToolbar
          filters={filters}
          roles={catalog.roles}
          onChange={updateFilters}
          onReset={resetFilters}
        />
      </Box>

      <BulkRolesBar
        selectedCount={activeSelectedIds.length}
        failures={bulkFailures}
        usersById={usersById}
        onOpenDialog={() => setBulkOpen(true)}
        onClear={() => {
          setSelectedIds([]);
          setBulkFailures([]);
        }}
        onDismissFailures={() => setBulkFailures([])}
      />

      <Box data-tour="usuarios-lista">
        <UsuariosList
          items={items}
          meta={meta}
          rolesByName={catalog.rolesByName}
          selectedId={selectedId}
          selection={selection}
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
      </Box>

      <BulkRolesDialog
        open={bulkOpen}
        selectedIds={activeSelectedIds}
        rolesCatalog={catalog.roles}
        onClose={() => setBulkOpen(false)}
        onComplete={handleBulkComplete}
      />

      <NuevoUsuarioPanel
        open={createOpen}
        catalog={catalog}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          if (created?.id) openPanel(created);
        }}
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
