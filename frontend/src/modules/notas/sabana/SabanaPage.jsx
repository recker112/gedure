import { useState } from "react";
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { notify } from "../../../components/notify/notify";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { ESCALA_EVALUACION_META, ESTADO_PERIODO_META } from "../../academico/academicoLabels";
import HistorialNotasDrawer from "../carga/HistorialNotasDrawer";
import {
  useExportarSabanaSeccionMutation,
  useGetSabanaSeccionQuery,
} from "../notasApi";
import FinalPrimariaTab from "./FinalPrimariaTab";
import RevisionesTab from "./RevisionesTab";
import SabanaTable from "./SabanaTable";

/**
 * Sábana digital y cierre de sección (`/gedure/notas/secciones/:seccionId/sabana`):
 * pestañas Sábana digital (+ exportar `.xlsx`), Revisión y pendientes (Media Técnica)
 * o Calificación final (Primaria), e Historial de la sección.
 */
export default function SabanaPage() {
  const { seccionId: rawId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [historialOpen, setHistorialOpen] = useState(false);

  const seccionId = Number(rawId);
  const validId = Number.isInteger(seccionId) && seccionId > 0;

  const can = useCanAccess();
  const canExport = can({ permission: "notas.sabana.exportar" });
  const canViewRevisiones = can({ permission: ["notas.nota.show", "notas.revision.update"] });

  const { data: sabana, isLoading, isError, error, refetch } = useGetSabanaSeccionQuery(seccionId, {
    skip: !validId,
  });
  const [exportar, { isLoading: exporting }] = useExportarSabanaSeccionMutation();

  const tituloSeccion = sabana ? `${sabana.seccion.grado} ${sabana.seccion.letra}` : "Sábana digital";
  useTitleHook(sabana ? `Sábana · ${tituloSeccion}` : "Sábana digital");

  const esNumerica = sabana?.seccion?.escala === "numerica";
  const rawTab = searchParams.get("tab");
  const tab =
    esNumerica && rawTab === "revisiones" && canViewRevisiones
      ? "revisiones"
      : !esNumerica && rawTab === "final-primaria"
        ? "final-primaria"
        : "sabana";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "sabana") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const handleExport = async () => {
    if (!sabana) return;
    try {
      const blob = await exportar(seccionId).unwrap();
      const slug = `${sabana.seccion.codigo || seccionId}-${sabana.periodo_escolar.nombre}`.toLowerCase();
      if (!downloadBlob(blob, `sabana-${slug}.xlsx`)) return;
      notify.success("Sábana Excel descargada.");
    } catch {
      // `exportarSabanaSeccion` ya notificó el error vía `handleQueryError`.
    }
  };

  const forbidden = isError && error?.status === 403;
  const notFound = !validId || (isError && error?.status === 404);
  const periodoMeta = ESTADO_PERIODO_META[sabana?.periodo_escolar?.estado] ?? {
    label: sabana?.periodo_escolar?.estado ?? "",
    color: "default",
  };
  const escalaMeta = sabana ? (ESCALA_EVALUACION_META[sabana.seccion.escala] ?? { label: sabana.seccion.escala }) : null;

  return (
    <Box>
      <Button
        component={RouterLink}
        to="/gedure/notas"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        size="small"
        sx={{ mb: 2, px: 0 }}
      >
        Volver a carga de notas
      </Button>

      {isLoading && (
        <Stack spacing={2}>
          <Skeleton width={280} height={36} />
          <Skeleton width={220} height={24} />
          <Skeleton variant="rounded" height={300} />
        </Stack>
      )}

      {!isLoading && forbidden && (
        <EmptyState
          icon={LockOutlinedIcon}
          title="No tienes acceso a esta sábana"
          text="Solo puedes consultar la sábana de las secciones donde impartes materias o eres docente guía."
        />
      )}

      {!isLoading && !forbidden && notFound && (
        <EmptyState
          icon={GradingOutlinedIcon}
          title="No se encontró esta sección"
          text="La sección solicitada no existe o fue eliminada."
        />
      )}

      {!isLoading && !forbidden && !notFound && (isError || !sabana) && (
        <LoadError title="No se pudo cargar la sábana digital" onRetry={refetch} />
      )}

      {!isLoading && sabana && (
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{ alignItems: { md: "flex-start" }, justifyContent: "space-between" }}
          >
            <Box>
              <SectionLabel sx={{ mb: 0.5 }}>
                {sabana.seccion.plan} · Sábana y cierre
              </SectionLabel>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15 }}>
                {tituloSeccion}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mt: 1, rowGap: 0.75 }}>
                <Chip
                  label={`${sabana.periodo_escolar.nombre} · ${periodoMeta.label}`}
                  color={periodoMeta.color}
                  size="small"
                />
                {escalaMeta && <Chip label={escalaMeta.label} size="small" variant="outlined" />}
                {sabana.seccion.docente_guia && (
                  <Typography variant="caption" color="textSecondary">
                    Docente guía: <strong>{sabana.seccion.docente_guia.name}</strong>
                  </Typography>
                )}
              </Stack>
            </Box>

            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
              {canExport && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<FileDownloadOutlinedIcon />}
                  loading={exporting}
                  onClick={handleExport}
                >
                  Exportar a Excel
                </Button>
              )}
              <Button
                variant="outlined"
                size="small"
                startIcon={<HistoryOutlinedIcon />}
                onClick={() => setHistorialOpen(true)}
              >
                Historial
              </Button>
            </Stack>
          </Stack>

          <Tabs
            value={tab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Sábana digital" value="sabana" />
            {esNumerica && canViewRevisiones && (
              <Tab label="Revisión y pendientes" value="revisiones" />
            )}
            {!esNumerica && (
              <Tab label="Calificación final" value="final-primaria" />
            )}
          </Tabs>

          {tab === "sabana" && (
            sabana.estudiantes.length === 0 ? (
              <EmptyState
                icon={GradingOutlinedIcon}
                title="Sin estudiantes inscritos"
                text="Esta sección no tiene estudiantes activos inscritos para mostrar en la sábana."
              />
            ) : (
              <SabanaTable sabana={sabana} />
            )
          )}

          {tab === "revisiones" && esNumerica && canViewRevisiones && (
            <RevisionesTab seccionId={seccionId} />
          )}

          {tab === "final-primaria" && !esNumerica && (
            <FinalPrimariaTab seccionId={seccionId} />
          )}

          <HistorialNotasDrawer
            open={historialOpen}
            onClose={() => setHistorialOpen(false)}
            seccionId={seccionId}
            titulo={`Historial · ${tituloSeccion}`}
          />
        </Stack>
      )}
    </Box>
  );
}
