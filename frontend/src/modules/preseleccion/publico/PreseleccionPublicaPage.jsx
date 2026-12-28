/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Components
 */
import MarkdownView from "../../../components/ui/MarkdownView";
import PageHeader from "../../../components/ui/PageHeader";
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDateRange } from "../../../components/utils/dates";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { useGetPreseleccionActivaQuery } from "../api/preseleccionApi";
import SolicitudPublicaForm from "./SolicitudPublicaForm";

/**
 * Página pública de preselección de nuevos ingresos (`/preseleccion`).
 */
export default function PreseleccionPublicaPage() {
  useTitleHook("Preselección");
  const { data: convocatoria, isLoading, isError, refetch } = useGetPreseleccionActivaQuery();

  return (
    <>
      <PageHeader
        eyebrow="Admisión de nuevos ingresos"
        title="Preselección"
        description="Postula a nuevos ingresos para Educación Primaria o Media Técnica, o consulta el estado de una solicitud registrada."
      />

      <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack spacing={3}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
          >
            <Typography variant="body2" color="textSecondary">
              ¿Ya enviaste una postulación?
            </Typography>
            <Button
              component={Link}
              to="/preseleccion/consultar"
              variant="outlined"
              size="small"
              startIcon={<SearchIcon />}
              sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}
            >
              Consultar mi solicitud
            </Button>
          </Stack>

          {isLoading ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={120} />
              <Skeleton variant="rounded" height={320} />
            </Stack>
          ) : isError ? (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={refetch}>
                  Reintentar
                </Button>
              }
            >
              No pudimos cargar la información de la convocatoria en este momento.
            </Alert>
          ) : !convocatoria ? (
            <Box
              sx={{
                p: { xs: 3, md: 5 },
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderLeft: 4,
                borderLeftColor: "primary.main",
                borderRadius: 1,
              }}
            >
              <SectionLabel>Proceso cerrado</SectionLabel>
              <Typography variant="h5" component="h2" sx={{ fontWeight: 600, mb: 1 }}>
                Actualmente no hay una convocatoria abierta
              </Typography>
              <Typography color="textSecondary" sx={{ mb: 3 }}>
                Cuando se habilite el próximo periodo de preselección podrás completar tu solicitud desde esta página. Si ya enviaste una postulación anterior, aún puedes consultar su estado.
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button component={Link} to="/preseleccion/consultar" variant="contained">
                  Consultar mi solicitud
                </Button>
                <Button component={Link} to="/contactanos" variant="outlined">
                  Ir a contacto
                </Button>
              </Stack>
            </Box>
          ) : (
            <Stack spacing={3}>
              <Box
                sx={{
                  p: { xs: 2.5, md: 4 },
                  bgcolor: "background.surface",
                  border: 1,
                  borderColor: "divider",
                  borderLeft: 4,
                  borderLeftColor: convocatoria.acepta_solicitudes ? "secondary.main" : "info.main",
                  borderRadius: 1,
                }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{ justifyContent: "space-between", alignItems: { sm: "flex-start" }, mb: 1.5 }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <SectionLabel>
                      {convocatoria.periodo_escolar?.nombre
                        ? `Periodo ${convocatoria.periodo_escolar.nombre}`
                        : "Convocatoria"}
                    </SectionLabel>
                    <Typography variant="h5" component="h2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {convocatoria.titulo}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    color={convocatoria.acepta_solicitudes ? "success" : "info"}
                    label={convocatoria.acepta_solicitudes ? "Recibiendo postulaciones" : "Fuera de plazo"}
                    sx={{ flexShrink: 0 }}
                  />
                </Stack>

                {(convocatoria.fecha_inicio || convocatoria.fecha_fin) && (
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
                    <CalendarMonthOutlinedIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="textSecondary">
                      {formatDateRange(convocatoria.fecha_inicio, convocatoria.fecha_fin)}
                    </Typography>
                  </Stack>
                )}

                {convocatoria.descripcion && (
                  <Box sx={{ mt: 2 }}>
                    <MarkdownView content={convocatoria.descripcion} />
                  </Box>
                )}

                {convocatoria.instrucciones && (
                  <>
                    <Divider sx={{ my: 2.5 }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                      Instrucciones y recaudos
                    </Typography>
                    <MarkdownView content={convocatoria.instrucciones} />
                  </>
                )}
              </Box>

              {convocatoria.acepta_solicitudes ? (
                <SolicitudPublicaForm convocatoria={convocatoria} />
              ) : (
                <Alert severity="info">
                  Esta convocatoria no está recibiendo postulaciones en la fecha actual
                  {convocatoria.fecha_inicio || convocatoria.fecha_fin
                    ? ` (periodo habilitado: ${formatDateRange(convocatoria.fecha_inicio, convocatoria.fecha_fin)}).`
                    : "."}
                </Alert>
              )}
            </Stack>
          )}
        </Stack>
      </Container>
    </>
  );
}
