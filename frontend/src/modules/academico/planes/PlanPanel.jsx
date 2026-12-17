/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";

/**
 * Module
 */
import { ESCALA_EVALUACION_META, NIVEL_EDUCATIVO_META } from "../academicoLabels";
import { useDeletePlanMutation, useGetPlanQuery } from "../academicoApi";
import GradoDialog from "./GradoDialog";
import GradosList from "./GradosList";
import PensumEditor from "./PensumEditor";

const PANEL_TITLE_ID = "plan-detail-panel-title";

/**
 * Panel lateral de detalle de un plan de estudio: metadatos, edición/borrado,
 * grados y acceso al editor de pensum por grado.
 */
export default function PlanPanel({
  planId,
  canCreate,
  canUpdate,
  canDestroy,
  onEditPlan,
  onClose,
}) {
  const [gradoModal, setGradoModal] = useState({ open: false, grado: null });
  const [pensumGrado, setPensumGrado] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: plan, isLoading, isError, refetch } = useGetPlanQuery(planId, { skip: !planId });
  const [deletePlan, { isLoading: eliminando }] = useDeletePlanMutation();

  const nivelMeta = plan ? NIVEL_EDUCATIVO_META[plan.nivel] : null;
  const escalaMeta = plan ? ESCALA_EVALUACION_META[plan.escala] : null;
  const nextOrden = plan?.grados?.length ? Math.max(...plan.grados.map((g) => g.orden)) + 1 : 1;

  // Mantiene sincronizado el grado activo del PensumEditor con la caché del plan
  const activePensumGrado = pensumGrado
    ? plan?.grados?.find((g) => g.id === pensumGrado.id) ?? pensumGrado
    : null;

  const handleDeletePlan = async () => {
    if (!plan) return;
    const res = await deletePlan(plan.id);
    if (!res.error) {
      setConfirmDelete(false);
      onClose();
    }
  };

  return (
    <>
      <ResponsivePanel open={Boolean(planId)} onClose={onClose} labelledBy={PANEL_TITLE_ID} width={640}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper" }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }} noWrap>
              {plan?.nombre ?? "Plan de estudio"}
            </Typography>
            {plan && (
              <Typography variant="caption" color="textSecondary">
                Código MPPE: {plan.codigo_ministerio} · Escala {escalaMeta?.label ?? plan.escala}
              </Typography>
            )}
          </Box>
          <IconButton onClick={onClose} aria-label="Cerrar panel">
            <CloseOutlinedIcon />
          </IconButton>
        </Box>
        <Divider />

        <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          {isLoading ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={48} />
              <Skeleton variant="rounded" height={200} />
            </Stack>
          ) : isError || !plan ? (
            <LoadError title="No se pudo cargar el plan de estudio" onRetry={refetch} />
          ) : (
            <Stack spacing={3}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                  {nivelMeta && <Chip label={nivelMeta.label} color={nivelMeta.color} size="small" />}
                  <Chip
                    label={plan.activo ? "Activo" : "Inactivo"}
                    color={plan.activo ? "success" : "default"}
                    size="small"
                    variant="outlined"
                  />
                </Stack>

                <Stack direction="row" spacing={1}>
                  {canUpdate && (
                    <Button size="small" variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => onEditPlan(plan)}>
                      Editar plan
                    </Button>
                  )}
                  {canDestroy && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteOutlineOutlinedIcon />}
                      onClick={() => setConfirmDelete(true)}
                    >
                      Eliminar
                    </Button>
                  )}
                </Stack>
              </Stack>

              <GradosList
                plan={plan}
                canCreate={canCreate}
                canUpdate={canUpdate}
                canDestroy={canDestroy}
                onAddGrado={() => setGradoModal({ open: true, grado: null })}
                onEditGrado={(g) => setGradoModal({ open: true, grado: g })}
                onEditPensum={(g) => setPensumGrado(g)}
              />
            </Stack>
          )}
        </Box>
      </ResponsivePanel>

      <GradoDialog
        open={gradoModal.open}
        planId={plan?.id}
        grado={gradoModal.grado}
        nextOrden={nextOrden}
        onClose={() => setGradoModal({ open: false, grado: null })}
      />

      {activePensumGrado && (
        <PensumEditor
          key={`${activePensumGrado.id}-${activePensumGrado.pensum?.length ?? 0}`}
          open
          planId={plan?.id}
          grado={activePensumGrado}
          canEdit={canUpdate}
          onClose={() => setPensumGrado(null)}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        title={`Eliminar ${plan?.nombre ?? "plan"}`}
        text="Se eliminará el plan junto con sus grados y pensum. Solo es posible si ninguno de sus grados tiene secciones."
        confirmLabel="Eliminar"
        color="error"
        loading={eliminando}
        onConfirm={handleDeletePlan}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
