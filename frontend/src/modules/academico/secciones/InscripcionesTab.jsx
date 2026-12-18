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
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AssignmentLateOutlinedIcon from "@mui/icons-material/AssignmentLateOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import SortByAlphaOutlinedIcon from "@mui/icons-material/SortByAlphaOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import {
  useDeleteInscripcionMutation,
  useGetInscripcionesQuery,
  useOrdenarListaSeccionMutation,
} from "../academicoApi";
import { ESTADO_INSCRIPCION_META } from "../academicoLabels";
import EditarInscripcionDialog from "./EditarInscripcionDialog";
import InscribirEstudiantesPanel from "./InscribirEstudiantesPanel";
import MateriasPendientesDialog from "./MateriasPendientesDialog";

/**
 * Pestaña de estudiantes inscritos en la sección: listado por número de lista,
 * inscripción en bloque, ordenamiento alfabético A–Z, traslado/retiro y materias
 * pendientes (solo Media Técnica).
 */
export default function InscripcionesTab({ seccion }) {
  const [estadoFiltro, setEstadoFiltro] = useState("activa");
  const [openInscribir, setOpenInscribir] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [pendientesId, setPendientesId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const can = useCanAccess();
  const canCreate = can({ permission: "academico.inscripcion.create" });
  const canUpdate = can({ permission: "academico.inscripcion.update" });
  const canDestroy = can({ permission: "academico.inscripcion.destroy" });

  const periodoCerrado = seccion.periodo_escolar?.estado === "cerrado";
  const isMediaTecnica = seccion.plan?.nivel === "media_tecnica";

  const { data: todasInscripciones = [], isLoading: loadingTodas } = useGetInscripcionesQuery(
    { seccionId: seccion.id, estado: "todos" },
    { skip: estadoFiltro === "activa" },
  );

  const inscripciones = estadoFiltro === "activa" ? (seccion.inscripciones ?? []) : todasInscripciones;
  const inscritosIds = new Set((seccion.inscripciones ?? []).map((i) => i.estudiante_id));
  const pendientesTarget = inscripciones.find((i) => i.id === pendientesId) ?? null;

  const [ordenarLista, { isLoading: sorting }] = useOrdenarListaSeccionMutation();
  const [deleteInscripcion, { isLoading: deleting }] = useDeleteInscripcionMutation();

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteInscripcion({ id: deleteTarget.id, seccionId: seccion.id });
    if (!res.error) setDeleteTarget(null);
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", flexWrap: "wrap" }}
      >
        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 180 } }}>
          <InputLabel id="inscripciones-filtro-estado">Mostrar</InputLabel>
          <Select
            labelId="inscripciones-filtro-estado"
            label="Mostrar"
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
          >
            <MenuItem value="activa">Solo activas</MenuItem>
            <MenuItem value="todos">Todas (incl. retiradas)</MenuItem>
          </Select>
        </FormControl>

        {!periodoCerrado && (
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            {canUpdate && (seccion.inscripciones?.length ?? 0) > 0 && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<SortByAlphaOutlinedIcon />}
                loading={sorting}
                onClick={() => ordenarLista(seccion.id)}
              >
                Ordenar lista A–Z
              </Button>
            )}
            {canCreate && (
              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddAlt1OutlinedIcon />}
                onClick={() => setOpenInscribir(true)}
              >
                Inscribir estudiantes
              </Button>
            )}
          </Stack>
        )}
      </Stack>

      {estadoFiltro === "todos" && loadingTodas ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={52} />
          <Skeleton variant="rounded" height={52} />
        </Stack>
      ) : inscripciones.length === 0 ? (
        <EmptyState
          icon={SchoolOutlinedIcon}
          title="No hay estudiantes inscritos"
          text={
            canCreate && !periodoCerrado
              ? "Inscribe estudiantes activos de forma individual o en bloque."
              : "Esta sección aún no tiene estudiantes en este filtro."
          }
          action={
            canCreate && !periodoCerrado ? (
              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddAlt1OutlinedIcon />}
                onClick={() => setOpenInscribir(true)}
              >
                Inscribir estudiantes
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Box
            component="table"
            aria-label="Estudiantes inscritos en la sección"
            sx={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              "& th": {
                px: 1.5,
                py: 1.25,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
                borderBottom: 1,
                borderColor: "text.primary",
                whiteSpace: "nowrap",
              },
              "& td": {
                px: 1.5,
                py: 1.4,
                borderBottom: 1,
                borderColor: "divider",
                verticalAlign: "middle",
              },
            }}
          >
            <thead>
              <tr>
                <th scope="col" style={{ width: 56 }}>#</th>
                <th scope="col">Estudiante</th>
                {isMediaTecnica && <th scope="col">Pendientes</th>}
                <th scope="col">Estado</th>
                {(canUpdate || canDestroy || (isMediaTecnica && canCreate)) && (
                  <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
                )}
              </tr>
            </thead>
            <tbody>
              {inscripciones.map((insc) => {
                const est = insc.estudiante;
                const nombre = est ? `${est.apellidos}, ${est.nombres}` : `Estudiante #${insc.estudiante_id}`;
                const estadoMeta = ESTADO_INSCRIPCION_META[insc.estado] ?? { label: insc.estado, color: "default" };
                const pendientesActivas = (insc.materias_pendientes ?? []).filter((m) => m.estado === "pendiente");
                const totalPendientes = (insc.materias_pendientes ?? []).length;

                return (
                  <tr key={insc.id}>
                    <td>
                      <Typography variant="body2" color="textSecondary" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                        {insc.numero_lista ?? "—"}
                      </Typography>
                    </td>
                    <td>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {nombre}
                      </Typography>
                      {est && (
                        <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                          {est.nacionalidad}-{est.cedula}
                        </Typography>
                      )}
                    </td>
                    {isMediaTecnica && (
                      <td>
                        {totalPendientes === 0 ? (
                          <Typography variant="caption" color="textSecondary">
                            Ninguna
                          </Typography>
                        ) : (
                          <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                            {insc.materias_pendientes.map((mp) => (
                              <Chip
                                key={mp.id}
                                size="small"
                                label={mp.materia?.nombre_corto ?? mp.materia?.codigo ?? `Mat #${mp.materia_id}`}
                                color={mp.estado === "pendiente" ? (pendientesActivas.length > 2 ? "error" : "warning") : "default"}
                                variant={mp.estado === "pendiente" ? "filled" : "outlined"}
                              />
                            ))}
                          </Stack>
                        )}
                      </td>
                    )}
                    <td>
                      <Chip size="small" label={estadoMeta.label} color={estadoMeta.color} variant="outlined" />
                    </td>
                    {(canUpdate || canDestroy || (isMediaTecnica && canCreate)) && (
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        {isMediaTecnica && (canCreate || canUpdate || canDestroy || totalPendientes > 0) && (
                          <Tooltip title="Materias pendientes">
                            <IconButton
                              size="small"
                              aria-label={`Materias pendientes de ${nombre}`}
                              onClick={() => setPendientesId(insc.id)}
                            >
                              <AssignmentLateOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canUpdate && !periodoCerrado && (
                          <Tooltip title="Gestionar / cambiar de sección">
                            <IconButton
                              size="small"
                              aria-label={`Gestionar inscripción de ${nombre}`}
                              onClick={() => setEditTarget(insc)}
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canDestroy && !periodoCerrado && (
                          <Tooltip title="Eliminar inscripción">
                            <IconButton
                              size="small"
                              color="error"
                              aria-label={`Eliminar inscripción de ${nombre}`}
                              onClick={() => setDeleteTarget(insc)}
                            >
                              <DeleteOutlineOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Box>
        </Box>
      )}

      {canCreate && !periodoCerrado && (
        <InscribirEstudiantesPanel
          open={openInscribir}
          seccion={seccion}
          inscritosIds={inscritosIds}
          onClose={() => setOpenInscribir(false)}
        />
      )}

      <EditarInscripcionDialog
        open={Boolean(editTarget)}
        seccion={seccion}
        inscripcion={editTarget}
        onClose={() => setEditTarget(null)}
      />

      <MateriasPendientesDialog
        open={Boolean(pendientesTarget)}
        seccion={seccion}
        inscripcion={pendientesTarget}
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDestroy={canDestroy}
        periodoCerrado={periodoCerrado}
        onClose={() => setPendientesId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar inscripción?"
        text="Esta acción elimina el registro de inscripción. Úsala solo para corregir una inscripción hecha por error."
        confirmLabel="Eliminar"
        color="error"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Stack>
  );
}
