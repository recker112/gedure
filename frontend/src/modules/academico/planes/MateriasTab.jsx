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
import InputAdornment from "@mui/material/InputAdornment";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import BookOutlinedIcon from "@mui/icons-material/BookOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";

/**
 * Module
 */
import { useDeleteMateriaMutation, useGetMateriasQuery } from "../academicoApi";
import MateriaPanel from "./MateriaPanel";

/**
 * Pestaña «Catálogo de materias» en `PlanesPage`: búsqueda, alta, edición y
 * eliminación de materias sin uso.
 */
export default function MateriasTab({ canCreate, canUpdate, canDestroy }) {
  const [search, setSearch] = useState("");
  const [panelState, setPanelState] = useState({ open: false, materia: null });
  const [materiaEliminar, setMateriaEliminar] = useState(null);

  const { data: materias = [], isLoading, isError, refetch } = useGetMateriasQuery(
    search.trim() ? { q: search.trim() } : undefined,
  );
  const [deleteMateria, { isLoading: eliminando }] = useDeleteMateriaMutation();

  const handleDelete = async () => {
    if (!materiaEliminar) return;
    const res = await deleteMateria(materiaEliminar.id);
    if (!res.error) setMateriaEliminar(null);
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
      >
        <TextField
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          label="Buscar materias"
          placeholder="Código, nombre o área"
          sx={{ minWidth: { sm: 300 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlinedIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        {canCreate && (
          <Button
            variant="contained"
            size="small"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setPanelState({ open: true, materia: null })}
            sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
          >
            Nueva materia
          </Button>
        )}
      </Stack>

      {isLoading ? (
        <Stack spacing={1.5}>
          <Skeleton variant="rounded" height={64} />
          <Skeleton variant="rounded" height={64} />
        </Stack>
      ) : isError ? (
        <LoadError title="No se pudo cargar el catálogo de materias" onRetry={refetch} />
      ) : materias.length === 0 ? (
        <EmptyState
          icon={BookOutlinedIcon}
          title={search.trim() ? "Ninguna materia coincide con la búsqueda" : "Aún no hay materias en el catálogo"}
          description={
            search.trim()
              ? "Prueba con otro código, nombre o área."
              : "Crea las materias una sola vez y luego vincúlalas al pensum de cada grado."
          }
          action={
            search.trim() ? (
              <Button size="small" variant="outlined" onClick={() => setSearch("")}>
                Limpiar búsqueda
              </Button>
            ) : canCreate ? (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddOutlinedIcon />}
                onClick={() => setPanelState({ open: true, materia: null })}
              >
                Nueva materia
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.surface", overflow: "hidden" }}>
          {materias.map((materia, idx) => {
            const enUso = (materia.pensum_count ?? 0) > 0;
            return (
              <Box
                key={materia.id}
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  alignItems: { sm: "center" },
                  justifyContent: "space-between",
                  gap: 1.5,
                  px: 2,
                  py: 1.5,
                  borderTop: idx === 0 ? 0 : 1,
                  borderColor: "divider",
                }}
              >
                <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                    <Chip label={materia.codigo} size="small" variant="outlined" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {materia.nombre}
                    </Typography>
                    {materia.es_pasantia && <Chip label="Pasantía" size="small" color="secondary" />}
                    {!materia.activa && <Chip label="Inactiva" size="small" />}
                  </Stack>
                  <Typography variant="caption" color="textSecondary">
                    Corto: {materia.nombre_corto}
                    {materia.area ? ` · ${materia.area}` : ""}
                    {` · En ${materia.pensum_count === 1 ? "1 pensum" : `${materia.pensum_count ?? 0} pensums`}`}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                  {canUpdate && (
                    <Tooltip title={`Editar ${materia.nombre}`}>
                      <IconButton
                        size="small"
                        aria-label={`Editar ${materia.nombre}`}
                        onClick={() => setPanelState({ open: true, materia })}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}

                  {canDestroy && (
                    <Tooltip title={enUso ? "Está en uso en al menos un pensum" : `Eliminar ${materia.nombre}`}>
                      <span>
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Eliminar ${materia.nombre}`}
                          disabled={enUso}
                          onClick={() => setMateriaEliminar(materia)}
                        >
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Box>
      )}

      <MateriaPanel
        open={panelState.open}
        materia={panelState.materia}
        onClose={() => setPanelState({ open: false, materia: null })}
      />

      <ConfirmDialog
        open={Boolean(materiaEliminar)}
        title={`Eliminar ${materiaEliminar?.nombre ?? "materia"}`}
        text="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        color="error"
        loading={eliminando}
        onConfirm={handleDelete}
        onClose={() => setMateriaEliminar(null)}
      />
    </Stack>
  );
}
