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
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";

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
import { ESCALA_EVALUACION_META, NIVEL_EDUCATIVO_META } from "../academicoLabels";
import { useGetPlanesQuery } from "../academicoApi";
import MateriasTab from "./MateriasTab";
import NuevoPlanPanel from "./NuevoPlanPanel";
import PlanPanel from "./PlanPanel";

/**
 * Pantalla de Planes de estudio y catálogo de materias (`/gedure/academico/planes`).
 */
export default function PlanesPage() {
  useTitleHook("Planes y materias");
  const [searchParams, setSearchParams] = useSearchParams();
  const [planForm, setPlanForm] = useState({ open: false, plan: null });

  const can = useCanAccess();
  const canCreate = can({ permission: "academico.plan.create" });
  const canUpdate = can({ permission: "academico.plan.update" });
  const canDestroy = can({ permission: "academico.plan.destroy" });

  const tab = searchParams.get("tab") === "materias" ? "materias" : "planes";
  const selectedPlanId = Number.parseInt(searchParams.get("plan") ?? "", 10) || null;

  const { data: planes = [], isLoading, isError, refetch } = useGetPlanesQuery(undefined, {
    skip: tab !== "planes",
  });

  const setTab = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "planes") next.delete("tab");
    else next.set("tab", nextTab);
    next.delete("plan");
    setSearchParams(next, { replace: true });
  };

  const openPlan = (plan) => {
    const next = new URLSearchParams(searchParams);
    next.set("plan", String(plan.id));
    setSearchParams(next, { replace: true });
  };

  const closePlan = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("plan");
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
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Académico</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Planes y materias
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Configura Primaria, las menciones de Media Técnica, sus grados, pensum y el catálogo único de materias.
          </Typography>
        </Box>

        {tab === "planes" && canCreate && (
          <Button
            variant="contained"
            size="small"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setPlanForm({ open: true, plan: null })}
            sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0 }}
          >
            Nuevo plan
          </Button>
        )}
      </Stack>

      <Tabs value={tab} onChange={setTab} sx={{ mt: 2.5, borderBottom: 1, borderColor: "divider" }}>
        <Tab label="Planes de estudio" value="planes" />
        <Tab label="Catálogo de materias" value="materias" />
      </Tabs>

      <Box sx={{ mt: 3 }}>
        {tab === "materias" ? (
          <MateriasTab canCreate={canCreate} canUpdate={canUpdate} canDestroy={canDestroy} />
        ) : isLoading ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={96} />
            <Skeleton variant="rounded" height={96} />
          </Stack>
        ) : isError ? (
          <LoadError title="No se pudieron cargar los planes de estudio" onRetry={refetch} />
        ) : planes.length === 0 ? (
          <EmptyState
            icon={AutoStoriesOutlinedIcon}
            title="Aún no hay planes de estudio"
            description="Crea Educación Primaria y las menciones de Media Técnica con sus códigos oficiales del ministerio."
            action={
              canCreate ? (
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddOutlinedIcon />}
                  onClick={() => setPlanForm({ open: true, plan: null })}
                >
                  Nuevo plan
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
              gap: 2,
            }}
          >
            {planes.map((plan) => {
              const nivel = NIVEL_EDUCATIVO_META[plan.nivel] ?? { label: plan.nivel, color: "default" };
              const escala = ESCALA_EVALUACION_META[plan.escala]?.label ?? plan.escala;
              const gradosCount = plan.grados?.length ?? 0;

              return (
                <Box
                  key={plan.id}
                  component="button"
                  type="button"
                  onClick={() => openPlan(plan)}
                  sx={{
                    textAlign: "left",
                    p: 2.5,
                    border: 1,
                    borderColor: selectedPlanId === plan.id ? "primary.main" : "divider",
                    borderRadius: 1.5,
                    bgcolor: "background.surface",
                    cursor: "pointer",
                    transition: "border-color 140ms ease",
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 0.5 }}>
                      <Typography variant="h6" component="h2" sx={{ fontWeight: 700, color: "text.primary" }}>
                        {plan.nombre}
                      </Typography>
                      <Stack direction="row" spacing={0.75}>
                        <Chip label={nivel.label} color={nivel.color} size="small" />
                        {!plan.activo && <Chip label="Inactivo" size="small" variant="outlined" />}
                      </Stack>
                    </Stack>

                    <Typography variant="body2" color="textSecondary">
                      Código MPPE: <strong>{plan.codigo_ministerio}</strong> · Escala {escala}
                    </Typography>

                    <Divider />

                    <Typography variant="caption" color="textSecondary">
                      {gradosCount === 1 ? "1 grado" : `${gradosCount} grados`} ·{" "}
                      {plan.pensum_count === 1 ? "1 materia asignada al pensum" : `${plan.pensum_count ?? 0} materias asignadas al pensum`}
                    </Typography>
                  </Stack>
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

      <NuevoPlanPanel
        open={planForm.open}
        plan={planForm.plan}
        onClose={() => setPlanForm({ open: false, plan: null })}
        onCreated={(created) => openPlan(created)}
      />

      <PlanPanel
        planId={selectedPlanId}
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDestroy={canDestroy}
        onEditPlan={(p) => setPlanForm({ open: true, plan: p })}
        onClose={closePlan}
      />
    </Box>
  );
}
