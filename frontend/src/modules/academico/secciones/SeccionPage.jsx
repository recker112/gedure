/**
 * React Router
 */
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";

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
import { BOLETAS_PERMISSIONS } from "../../documentos/config";
import { NOTAS_MODULE_PERMISSIONS } from "../../notas/config";
import { useGetSeccionQuery } from "../academicoApi";
import { ESTADO_PERIODO_META, NIVEL_EDUCATIVO_META, formatSeccionTitulo } from "../academicoLabels";
import AsignacionesTab from "./AsignacionesTab";
import InscripcionesTab from "./InscripcionesTab";
import SeccionDatosTab from "./SeccionDatosTab";

/**
 * Ficha de sección (`/gedure/academico/secciones/:id`): pestañas Estudiantes,
 * Profesores y Datos. Respeta la vista acotada de profesores (403 si es ajena).
 */
export default function SeccionPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const can = useCanAccess();
  const canManageDatos = can({ permission: ["academico.seccion.update", "academico.seccion.destroy"] });
  const canNotas = can({ permission: NOTAS_MODULE_PERMISSIONS });
  const canBoletas = can({ permission: BOLETAS_PERMISSIONS });

  const { data: seccion, isLoading, isError, error, refetch } = useGetSeccionQuery(numericId, {
    skip: !validId,
  });

  const titulo = formatSeccionTitulo(seccion);
  useTitleHook(titulo || "Sección");

  const rawTab = searchParams.get("tab");
  const tab =
    rawTab === "profesores"
      ? "profesores"
      : rawTab === "datos" && canManageDatos
        ? "datos"
        : "estudiantes";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "estudiantes") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const forbidden = isError && error?.status === 403;
  const notFound = !validId || (isError && error?.status === 404);

  const periodoMeta = ESTADO_PERIODO_META[seccion?.periodo_escolar?.estado] ?? {
    label: seccion?.periodo_escolar?.estado ?? "",
    color: "default",
  };
  const nivelMeta = NIVEL_EDUCATIVO_META[seccion?.plan?.nivel] ?? {
    label: seccion?.plan?.nivel ?? "",
    color: "default",
  };
  const excesoCupo =
    seccion &&
    seccion.capacidad !== null &&
    seccion.capacidad !== undefined &&
    seccion.inscripciones_count > seccion.capacidad;

  return (
    <Box>
      <Button
        component={RouterLink}
        to="/gedure/academico/secciones"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        size="small"
        sx={{ mb: 2, px: 0 }}
      >
        Volver a secciones
      </Button>

      {isLoading && (
        <Stack spacing={2.5}>
          <Skeleton width={280} height={36} />
          <Skeleton width={200} height={22} />
          <Skeleton variant="rounded" height={240} />
        </Stack>
      )}

      {!isLoading && forbidden && (
        <EmptyState
          icon={LockOutlinedIcon}
          title="No tienes acceso a esta sección"
          text="Solo puedes consultar las secciones donde impartes materias o eres profesor guía."
        />
      )}

      {!isLoading && !forbidden && notFound && (
        <EmptyState
          icon={GroupsOutlinedIcon}
          title="No se encontró esta sección"
          text="La sección solicitada no existe o ya fue eliminada."
        />
      )}

      {!isLoading && !forbidden && !notFound && (isError || !seccion) && (
        <LoadError title="No se pudo cargar la sección" onRetry={refetch} />
      )}

      {!isLoading && seccion && (
        <>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ alignItems: { sm: "flex-start" }, justifyContent: "space-between" }}
          >
            <Box>
              <SectionLabel sx={{ mb: 0.5 }}>
                {seccion.periodo_escolar?.nombre ?? "Periodo"} · {nivelMeta.label}
              </SectionLabel>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15 }}>
                {titulo}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mt: 1, rowGap: 0.75 }}>
                <Chip label={`${seccion.periodo_escolar?.nombre} · ${periodoMeta.label}`} color={periodoMeta.color} size="small" />
                {seccion.codigo && (
                  <Chip label={seccion.codigo} size="small" variant="outlined" sx={{ fontFamily: "monospace" }} />
                )}
                {!seccion.activa && <Chip label="Inactiva" size="small" variant="outlined" />}
                <Chip
                  size="small"
                  variant="outlined"
                  color={excesoCupo ? "warning" : "default"}
                  label={
                    seccion.capacidad
                      ? `${seccion.inscripciones_count} / ${seccion.capacidad} estudiantes`
                      : `${seccion.inscripciones_count} estudiantes`
                  }
                />
                {seccion.docente_guia && (
                  <Typography variant="caption" color="textSecondary">
                    Profesor guía: <strong>{seccion.docente_guia.name}</strong>
                  </Typography>
                )}
              </Stack>
            </Box>

            {(canNotas || canBoletas) && (
              <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap", rowGap: 1 }}>
                {canNotas && (
                  <Button
                    component={RouterLink}
                    to={`/gedure/notas/secciones/${seccion.id}/sabana`}
                    variant="outlined"
                    size="small"
                    startIcon={<TableChartOutlinedIcon />}
                  >
                    Sábana de notas
                  </Button>
                )}
                {canBoletas && (
                  <Button
                    component={RouterLink}
                    to={`/gedure/documentos?periodo_id=${seccion.periodo_escolar_id}&seccion_id=${seccion.id}`}
                    variant="outlined"
                    size="small"
                    startIcon={<PictureAsPdfOutlinedIcon />}
                  >
                    Boletas
                  </Button>
                )}
              </Stack>
            )}
          </Stack>

          {excesoCupo && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Esta sección tiene {seccion.inscripciones_count} estudiantes inscritos y su capacidad orientativa es {seccion.capacidad}.
            </Alert>
          )}

          <Tabs
            value={tab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mt: 2.5, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label={`Estudiantes (${seccion.inscripciones_count ?? 0})`} value="estudiantes" />
            <Tab label={`Profesores (${seccion.asignaciones?.length ?? 0}/${seccion.pensum?.length ?? 0})`} value="profesores" />
            {canManageDatos && <Tab label="Datos" value="datos" />}
          </Tabs>

          <Box sx={{ mt: 3 }}>
            {tab === "estudiantes" && <InscripcionesTab seccion={seccion} />}
            {tab === "profesores" && (
              <AsignacionesTab
                key={`${seccion.id}-${(seccion.asignaciones ?? []).map((a) => `${a.materia_id}:${a.profesor_id}`).join(",")}`}
                seccion={seccion}
              />
            )}
            {tab === "datos" && canManageDatos && (
              <SeccionDatosTab
                key={`${seccion.id}-${seccion.updated_at ?? ""}`}
                seccion={seccion}
              />
            )}
          </Box>
        </>
      )}
    </Box>
  );
}
