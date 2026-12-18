/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useNavigate, useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetPeriodosQuery, useGetPlanesQuery, useGetSeccionesQuery } from "../academicoApi";
import CopiarSeccionesDialog from "./CopiarSeccionesDialog";
import NuevaSeccionPanel from "./NuevaSeccionPanel";
import SeccionesGrid from "./SeccionesGrid";
import SeccionesToolbar from "./SeccionesToolbar";

/**
 * Listado de secciones escolares (`/gedure/academico/secciones`).
 * Para profesores que solo tienen `academico.seccion.show`, muestra únicamente
 * sus secciones asignadas o guiadas sin solicitar catálogos administrativos.
 */
export default function SeccionesPage() {
  useTitleHook("Secciones");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [openCreate, setOpenCreate] = useState(false);
  const [openCopy, setOpenCopy] = useState(false);

  const can = useCanAccess();
  const canCreate = can({ permission: "academico.seccion.create" });
  const canPeriodos = can({ permission: "academico.periodo.show" });
  const canPlanes = can({ permission: "academico.plan.show" });

  const { data: periodos = [] } = useGetPeriodosQuery(undefined, { skip: !canPeriodos });
  const { data: planes = [] } = useGetPlanesQuery(undefined, { skip: !canPlanes });

  const paramPeriodo = Number.parseInt(searchParams.get("periodo") ?? "", 10) || null;
  const planId = Number.parseInt(searchParams.get("plan") ?? "", 10) || null;
  const gradoId = Number.parseInt(searchParams.get("grado") ?? "", 10) || null;
  const search = searchParams.get("q") ?? "";

  const defaultPeriodoId = periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? null;
  const periodoId = canPeriodos ? (paramPeriodo ?? defaultPeriodoId) : null;
  const selectedPeriodo = periodos.find((p) => p.id === periodoId) ?? null;
  const canCopyToSelected =
    canCreate && canPeriodos && Boolean(selectedPeriodo) && selectedPeriodo.estado !== "cerrado" && periodos.length > 1;

  const selectedPlan = planes.find((p) => p.id === planId) ?? null;
  const grados = selectedPlan?.grados ?? [];

  const queryParams = {
    ...(periodoId ? { periodo_escolar_id: periodoId } : {}),
    ...(planId ? { plan_estudio_id: planId } : {}),
    ...(gradoId ? { grado_id: gradoId } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
  };

  const { data: secciones = [], isLoading, isError, refetch } = useGetSeccionesQuery(queryParams);

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === undefined || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  };

  const isScopedTeacher = !canCreate && !canPeriodos && !canPlanes;

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>{isScopedTeacher ? "Docencia · Académico" : "Administración · Académico"}</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            {isScopedTeacher ? "Mis secciones" : "Secciones"}
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            {isScopedTeacher
              ? "Consulta tus secciones asignadas y la lista de estudiantes de cada una."
              : "Organiza secciones por periodo, asigna profesores por materia y gestiona las inscripciones."}
          </Typography>
        </Box>

        {canCreate && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0, flexWrap: "wrap", rowGap: 1 }}
          >
            {canCopyToSelected && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ContentCopyOutlinedIcon />}
                onClick={() => setOpenCopy(true)}
              >
                Copiar de otro periodo
              </Button>
            )}
            <Button
              variant="contained"
              size="small"
              startIcon={<AddOutlinedIcon />}
              onClick={() => setOpenCreate(true)}
            >
              Nueva sección
            </Button>
          </Stack>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={3}>
        <SeccionesToolbar
          periodos={periodos}
          planes={planes}
          grados={grados}
          canPeriodos={canPeriodos}
          canPlanes={canPlanes}
          periodoId={periodoId}
          planId={planId}
          gradoId={gradoId}
          search={search}
          onPeriodoChange={(nextId) => updateParams({ periodo: nextId })}
          onPlanChange={(nextId) => updateParams({ plan: nextId, grado: null })}
          onGradoChange={(nextId) => updateParams({ grado: nextId })}
          onSearchChange={(q) => updateParams({ q })}
        />

        {isLoading ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
              gap: 2,
            }}
          >
            {[0, 1, 2].map((idx) => (
              <Skeleton key={idx} variant="rounded" height={152} />
            ))}
          </Box>
        ) : isError ? (
          <LoadError title="No se pudieron cargar las secciones" onRetry={refetch} />
        ) : secciones.length === 0 ? (
          <EmptyState
            icon={GroupsOutlinedIcon}
            title={isScopedTeacher ? "Aún no tienes secciones asignadas" : "No hay secciones para este filtro"}
            text={
              isScopedTeacher
                ? "Cuando la coordinación te asigne materias o una guía de sección aparecerán aquí."
                : "Crea la primera sección del periodo o ajusta los filtros seleccionados."
            }
            action={
              canCreate ? (
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", justifyContent: "center", rowGap: 1 }}>
                  {canCopyToSelected && (
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<ContentCopyOutlinedIcon />}
                      onClick={() => setOpenCopy(true)}
                    >
                      Copiar de otro periodo
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddOutlinedIcon />}
                    onClick={() => setOpenCreate(true)}
                  >
                    Nueva sección
                  </Button>
                </Stack>
              ) : undefined
            }
          />
        ) : (
          <SeccionesGrid secciones={secciones} />
        )}
      </Stack>

      {canCreate && (
        <NuevaSeccionPanel
          open={openCreate}
          periodos={periodos}
          planes={planes}
          defaultPeriodoId={periodoId}
          defaultPlanId={planId}
          onClose={() => setOpenCreate(false)}
          onCreated={(created) => navigate(`/gedure/academico/secciones/${created.id}`)}
        />
      )}

      {canCopyToSelected && (
        <CopiarSeccionesDialog
          open={openCopy}
          periodoDestino={selectedPeriodo}
          periodos={periodos}
          onClose={() => setOpenCopy(false)}
        />
      )}
    </Box>
  );
}
