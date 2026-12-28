/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useSearchParams } from "react-router-dom";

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
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetEstudiantesQuery } from "../usuariosApi";
import {
  DEFAULT_ESTUDIANTE_FILTERS,
  hasActiveEstudiantesFilters,
  readEstudiantesFilters,
  readSelectedEstudianteId,
  toEstudiantesQueryArgs,
  toEstudiantesSearchParams,
} from "./estudiantesFilters";
import EstudiantesList from "./list/EstudiantesList";
import EstudiantesToolbar from "./list/EstudiantesToolbar";
import ExportarEstudiantesButton from "./list/ExportarEstudiantesButton";
import EstudiantePanel from "./panel/EstudiantePanel";
import NuevoEstudiantePanel from "./NuevoEstudiantePanel";

/**
 * Pantalla de administración de estudiantes (`/gedure/usuarios/estudiantes`):
 * listado paginado con filtros en URL, exportación a Excel, alta y ficha lateral.
 */
export default function EstudiantesPage() {
  useTitleHook("Estudiantes");
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);

  const can = useCanAccess();
  const canCreate = can({ permission: "usuarios.estudiante.create" });
  const canExport = can({ permission: "usuarios.estudiante.exportar" });

  const filters = readEstudiantesFilters(searchParams);
  const selectedId = readSelectedEstudianteId(searchParams);

  const { data, isLoading, isFetching, isError, refetch } = useGetEstudiantesQuery(toEstudiantesQueryArgs(filters));

  const items = data?.items ?? [];
  const meta = data?.meta;
  const initialEstudiante = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;

  const updateFilters = (patch) => {
    const nextFilters = { ...filters, ...patch };
    setSearchParams(toEstudiantesSearchParams(nextFilters, searchParams), { replace: true });
  };

  const resetFilters = () => {
    setSearchParams(toEstudiantesSearchParams(DEFAULT_ESTUDIANTE_FILTERS, searchParams), { replace: true });
  };

  const openPanel = (estudiante) => {
    const next = new URLSearchParams(searchParams);
    next.set("id", String(estudiante.id));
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
            Estudiantes
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Gestiona la ficha de los estudiantes registrados y sus vínculos con representantes.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={1.25}
          sx={{ alignItems: "center", justifyContent: { xs: "flex-start", sm: "flex-end" }, flexWrap: "wrap", rowGap: 1 }}
        >
          {typeof meta?.total === "number" && (
            <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap", mr: 0.5 }}>
              {meta.total === 1 ? "1 estudiante" : `${meta.total} estudiantes`}
            </Typography>
          )}
          {canExport && <ExportarEstudiantesButton filters={filters} />}
          {canCreate && (
            <Button
              variant="contained"
              size="small"
              startIcon={<PersonAddAlt1OutlinedIcon />}
              onClick={() => setCreateOpen(true)}
            >
              Nuevo estudiante
            </Button>
          )}
        </Stack>
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <EstudiantesToolbar filters={filters} onChange={updateFilters} onReset={resetFilters} />

      <EstudiantesList
        items={items}
        meta={meta}
        selectedId={selectedId}
        page={filters.page}
        perPage={filters.perPage}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        filtered={hasActiveEstudiantesFilters(filters)}
        onSelect={openPanel}
        onRetry={refetch}
        onResetFilters={resetFilters}
        onPageChange={(page) => updateFilters({ page })}
        onPerPageChange={(perPage) => updateFilters({ perPage, page: 1 })}
      />

      <NuevoEstudiantePanel
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          if (created?.id) openPanel(created);
        }}
      />

      <EstudiantePanel
        selectedId={selectedId}
        initialEstudiante={initialEstudiante}
        onClose={closePanel}
      />
    </Box>
  );
}
