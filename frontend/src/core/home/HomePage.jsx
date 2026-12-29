/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

/**
 * Components
 */
import MarbeteTag from "../../components/ui/MarbeteTag";
import { formatDateRange } from "../../components/utils/dates";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { useGetPreseleccionActivaQuery } from "../../modules/preseleccion/api/preseleccionApi";
import HomeHero from "./HomeHero";
import HomeIdentitySection from "./HomeIdentitySection";
import HomeNewsSection from "./HomeNewsSection";
import HomeOfertaSection from "./HomeOfertaSection";

export default function HomePage() {
  useTitleHook(null);
  const { data: convocatoriaActiva } = useGetPreseleccionActivaQuery();

  return (
    <>
      <HomeHero />

      <HomeIdentitySection />

      <HomeOfertaSection />

      {/* Convocatoria de preselección abierta (condicional) */}
      {convocatoriaActiva?.acepta_solicitudes && (
        <Box
          component="section"
          aria-labelledby="preseleccion-cta-titulo"
          sx={{
            py: { xs: 4, md: 5 },
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Container maxWidth="lg">
            <Box
              sx={{
                p: { xs: 3, md: 4 },
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderLeft: 4,
                borderLeftColor: "secondary.main",
                borderRadius: 1,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
                gap: 3,
                alignItems: "center",
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <MarbeteTag color="secondary" holeColor="background.surface">
                  Preselección abierta
                </MarbeteTag>
                <Typography id="preseleccion-cta-titulo" variant="h5" component="h2" sx={{ mt: 1.25, mb: 0.75 }}>
                  {convocatoriaActiva.titulo}
                </Typography>
                <Typography color="textSecondary" sx={{ fontSize: 15 }}>
                  {convocatoriaActiva.periodo_escolar?.nombre ? `Periodo ${convocatoriaActiva.periodo_escolar.nombre}` : "Postulaciones de nuevos ingresos"}
                  {convocatoriaActiva.fecha_inicio || convocatoriaActiva.fecha_fin
                    ? ` · ${formatDateRange(convocatoriaActiva.fecha_inicio, convocatoriaActiva.fecha_fin)}`
                    : ""}
                </Typography>
              </Box>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                <Button component={Link} to="/preseleccion" variant="contained" size="large" endIcon={<ArrowForwardIcon />}>
                  Postular ahora
                </Button>
                <Button component={Link} to="/preseleccion/consultar" variant="outlined" size="large">
                  Consultar solicitud
                </Button>
              </Stack>
            </Box>
          </Container>
        </Box>
      )}

      <HomeNewsSection />
    </>
  );
}
