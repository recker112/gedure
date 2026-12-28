/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { BOLETAS_PERMISSIONS } from "../../documentos/config";

/**
 * Modules
 */
import { ESCALA_EVALUACION_META, NIVEL_EDUCATIVO_META } from "../../academico/academicoLabels";

/**
 * Tarjeta de una sección dentro del Hub de Notas: muestra el grado, plan,
 * escala y la lista de materias accesibles con progreso de carga.
 */
export default function NotasSeccionCard({ seccion, periodoId, lapso, canEdit }) {
  const can = useCanAccess();
  const canBoletas = can({ permission: BOLETAS_PERMISSIONS });
  const boletasPeriodoId = seccion.periodo_escolar_id ?? periodoId;
  const nivelMeta = NIVEL_EDUCATIVO_META[seccion.nivel] ?? { label: seccion.nivel, color: "default" };
  const escalaMeta = ESCALA_EVALUACION_META[seccion.escala] ?? { label: seccion.escala };
  const materias = seccion.materias ?? [];

  return (
    <Box
      component="section"
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        overflow: "hidden",
      }}
    >
      <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 2 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700, fontSize: 18 }}>
                {seccion.grado} {seccion.letra}
              </Typography>
              <Chip label={seccion.plan} size="small" variant="outlined" />
              <Chip label={nivelMeta.label} size="small" color={nivelMeta.color} variant="outlined" />
              <Chip label={escalaMeta.label} size="small" variant="outlined" />
              {seccion.es_docente_guia && (
                <Chip label="Docente guía" size="small" color="secondary" variant="outlined" />
              )}
            </Stack>
          </Box>

          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexShrink: 0 }}>
            <Typography variant="caption" color="textSecondary">
              {seccion.inscripciones_count}{" "}
              {seccion.inscripciones_count === 1 ? "estudiante" : "estudiantes"}
            </Typography>
            <Button
              component={RouterLink}
              to={`/gedure/notas/secciones/${seccion.id}/sabana`}
              variant="outlined"
              size="small"
              startIcon={<TableChartOutlinedIcon />}
            >
              Sábana
            </Button>
            {canBoletas && (
              <Button
                component={RouterLink}
                to={`/gedure/documentos?${boletasPeriodoId ? `periodo_id=${boletasPeriodoId}&` : ""}seccion_id=${seccion.id}`}
                variant="outlined"
                size="small"
                startIcon={<PictureAsPdfOutlinedIcon />}
              >
                Boletas
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      <Divider />

      {materias.length === 0 ? (
        <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 2.5 }}>
          <Typography variant="body2" color="textSecondary">
            No tienes materias asignadas en esta sección.
          </Typography>
        </Box>
      ) : (
        <Stack divider={<Divider flexItem />}>
          {materias.map((mat) => {
            const total = mat.total_estudiantes ?? 0;
            const cargadas = mat.cargadas ?? 0;
            const porcentaje = total > 0 ? Math.min(100, Math.round((cargadas / total) * 100)) : 0;
            const completa = total > 0 && cargadas >= total;
            const qs = lapso?.id ? `?lapso=${lapso.id}` : "";
            const to = `/gedure/notas/secciones/${seccion.id}/materias/${mat.id}${qs}`;

            return (
              <Box
                key={mat.id}
                sx={{
                  px: { xs: 2, sm: 2.5 },
                  py: 1.75,
                  display: "flex",
                  flexDirection: { xs: "column", md: "row" },
                  alignItems: { md: "center" },
                  justifyContent: "space-between",
                  gap: 1.5,
                }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {mat.nombre}
                    </Typography>
                    {mat.codigo && (
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        ({mat.codigo})
                      </Typography>
                    )}
                    {mat.es_pasantia && <Chip label="Pasantía" size="small" color="secondary" />}
                    {mat.tiene_cuaderno && (
                      <Chip
                        icon={<MenuBookOutlinedIcon />}
                        label="Cuaderno"
                        size="small"
                        color="info"
                        variant="outlined"
                      />
                    )}
                  </Stack>

                  {mat.profesor && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
                      Profesor: {mat.profesor.name}
                    </Typography>
                  )}
                </Box>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{ alignItems: { sm: "center" }, flexShrink: 0 }}
                >
                  <Box sx={{ minWidth: 150 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
                      <Typography variant="caption" color={completa ? "success.main" : "textSecondary"} sx={{ fontWeight: 600 }}>
                        {cargadas}/{total} cargadas
                      </Typography>
                      {completa && <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 16 }} />}
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={porcentaje}
                      color={completa ? "success" : "primary"}
                      aria-label={`Progreso de carga de ${mat.nombre}: ${cargadas} de ${total}`}
                      sx={{ height: 5, borderRadius: 1 }}
                    />
                  </Box>

                  <Button
                    component={RouterLink}
                    to={to}
                    variant={canEdit ? "contained" : "outlined"}
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    disabled={!lapso}
                    sx={{ whiteSpace: "nowrap" }}
                  >
                    {canEdit ? "Cargar notas" : "Ver planilla"}
                  </Button>
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
