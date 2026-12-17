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
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useCrearPlantillaGradosMutation, useDeleteGradoMutation } from "../academicoApi";

/**
 * Listado ordenado de los grados de un plan de estudio dentro de `PlanPanel`,
 * con generación rápida de la plantilla 1.º–6.º y accesos al editor de pensum.
 */
export default function GradosList({
  plan,
  canCreate,
  canUpdate,
  canDestroy,
  onAddGrado,
  onEditGrado,
  onEditPensum,
}) {
  const [gradoEliminar, setGradoEliminar] = useState(null);

  const [crearPlantilla, { isLoading: generando }] = useCrearPlantillaGradosMutation();
  const [deleteGrado, { isLoading: eliminando }] = useDeleteGradoMutation();

  const grados = plan.grados ?? [];

  const handleDelete = async () => {
    if (!gradoEliminar) return;
    const res = await deleteGrado({ id: gradoEliminar.id, planId: plan.id });
    if (!res.error) setGradoEliminar(null);
  };

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <SectionLabel sx={{ mb: 0 }}>Grados y pensum ({grados.length})</SectionLabel>
        {canCreate && (
          <Stack direction="row" spacing={1}>
            {grados.length === 0 && (
              <Button
                size="small"
                variant="contained"
                startIcon={<AutoFixHighOutlinedIcon />}
                loading={generando}
                onClick={() => crearPlantilla(plan.id)}
              >
                Generar grados 1.º–6.º
              </Button>
            )}
            <Button size="small" variant="outlined" startIcon={<AddOutlinedIcon />} onClick={onAddGrado}>
              Añadir grado
            </Button>
          </Stack>
        )}
      </Stack>

      {grados.length === 0 ? (
        <Box sx={{ p: 2.5, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.surface" }}>
          <Typography variant="body2" color="textSecondary">
            Este plan aún no tiene grados. Usa «Generar grados 1.º–6.º» para cargar la estructura estándar del nivel o
            añade los grados manualmente.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.surface", overflow: "hidden" }}>
          {grados.map((grado, index) => {
            const count = grado.pensum?.length ?? grado.pensum_count ?? 0;
            return (
              <Box
                key={grado.id}
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  alignItems: { sm: "center" },
                  justifyContent: "space-between",
                  gap: 1.5,
                  px: 2,
                  py: 1.5,
                  borderTop: index === 0 ? 0 : 1,
                  borderColor: "divider",
                }}
              >
                <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                    <Chip label={`${grado.orden}`} size="small" variant="outlined" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {grado.nombre}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      ({grado.nombre_corto})
                    </Typography>
                    {grado.es_egreso && <Chip label="Egreso" size="small" color="primary" />}
                  </Stack>
                  <Typography variant="caption" color="textSecondary">
                    {count === 1 ? "1 materia en el pensum" : `${count} materias en el pensum`}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<ListAltOutlinedIcon />}
                    onClick={() => onEditPensum(grado)}
                  >
                    {canUpdate ? "Pensum" : "Ver pensum"}
                  </Button>

                  {canUpdate && (
                    <Tooltip title={`Editar ${grado.nombre}`}>
                      <IconButton size="small" aria-label={`Editar ${grado.nombre}`} onClick={() => onEditGrado(grado)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}

                  {canDestroy && (
                    <Tooltip title={`Eliminar ${grado.nombre}`}>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Eliminar ${grado.nombre}`}
                        onClick={() => setGradoEliminar(grado)}
                      >
                        <DeleteOutlineOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Box>
      )}

      <ConfirmDialog
        open={Boolean(gradoEliminar)}
        title={`Eliminar ${gradoEliminar?.nombre ?? "grado"}`}
        text="Se eliminará el grado junto con su pensum. Solo es posible si no tiene secciones ni historial."
        confirmLabel="Eliminar"
        color="error"
        loading={eliminando}
        onConfirm={handleDelete}
        onClose={() => setGradoEliminar(null)}
      />
    </Stack>
  );
}
