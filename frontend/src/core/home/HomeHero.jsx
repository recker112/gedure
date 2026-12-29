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
import Crest from "../../components/brand/Crest";
import GedureLogo from "../../components/brand/GedureLogo";
import MarbeteTag from "../../components/ui/MarbeteTag";
import { useSessionNav } from "../../hooks/auth/useSessionNav";
import { SCHOOL } from "../../school";
import facade from "../../assets/img/fachada.webp";

const YEARS_FOUNDED = new Date().getFullYear() - SCHOOL.founded;

/**
 * Portada split de alto contraste (Variante 2): bloque azul marino sólido con
 * el escudo, marbete editorial y lema en Lora a la izquierda; foto limpia de
 * la fachada con placa de dirección a la derecha.
 */
export default function HomeHero() {
  const session = useSessionNav();
  const gedureTo = session.status === "guest" ? "/auth" : session.to;
  const gedureLabel =
    session.status === "guest"
      ? "Entrar a Gedure"
      : session.status === "member"
        ? "Ir a Gedure"
        : "Continuar verificación";

  return (
    <Box component="header">
      {/* Cinta institucional discreta */}
      <Box
        sx={{
          display: { xs: "none", sm: "block" },
          bgcolor: "background.surface",
          borderBottom: 1,
          borderColor: "divider",
          py: 0.85,
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
            fontSize: 12,
            color: "text.secondary",
          }}
        >
          <span>Parroquia Nuestra Señora de Candelaria · {SCHOOL.city}, Edo. Aragua</span>
          <span>
            {SCHOOL.contact.schedule}
            {SCHOOL.contact.email ? ` · ${SCHOOL.contact.email}` : ""}
          </span>
        </Container>
      </Box>

      {/* Split editorial + fachada */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.05fr 0.95fr" },
          minHeight: { md: 520 },
          borderBottom: 1,
          borderColor: "text.primary",
        }}
      >
        <Box
          sx={(theme) => ({
            bgcolor: theme.palette.hero.background,
            color: "#F5F7FA",
            px: { xs: 3, sm: 5, md: 6, lg: 8 },
            py: { xs: 5, md: 6.5 },
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 3.5,
          })}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1.5 }}>
            <Crest height={54} inverted decorative />
            <MarbeteTag
              sx={(theme) => ({
                bgcolor: theme.palette.hero.cta,
                color: theme.palette.hero.ctaText,
                "&::before": {
                  bgcolor: theme.palette.hero.background,
                },
              })}
            >
              Año Escolar 2026–2027
            </MarbeteTag>
          </Stack>

          <Box className="gedure-rise">
            <Typography
              component="p"
              sx={(theme) => ({
                fontSize: 11,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: theme.palette.hero.accent,
                fontWeight: 600,
                mb: 1.5,
              })}
            >
              Complejo Educativo Privado · {SCHOOL.city}
            </Typography>

            <Typography
              variant="h1"
              sx={(theme) => ({
                fontSize: { xs: 34, sm: 44, md: 50 },
                lineHeight: 1.07,
                fontWeight: 600,
                mb: 2,
                "& em": {
                  fontStyle: "italic",
                  fontWeight: 400,
                  color: theme.palette.hero.accent,
                },
              })}
            >
              Enfocados en el <em>Estudio</em> y la <em>Fe</em>
            </Typography>

            <Typography
              sx={{
                maxWidth: 530,
                fontSize: { xs: 15.5, md: 16.5 },
                color: "rgba(245, 247, 250, 0.86)",
                lineHeight: 1.65,
                mb: 3.25,
              }}
            >
              Formación integral en valores cristianos católicos, desde Educación Primaria hasta nuestras menciones de Media Técnica (1.º a 6.º año) en Telemática, Administración y Contabilidad.
            </Typography>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button
                component={Link}
                to="/nosotros"
                variant="contained"
                size="large"
                endIcon={<ArrowForwardIcon />}
                sx={(theme) => ({
                  bgcolor: theme.palette.hero.cta,
                  color: theme.palette.hero.ctaText,
                  "&:hover": { bgcolor: theme.palette.hero.ctaHover },
                })}
              >
                Conoce el colegio
              </Button>
              <Button
                component={Link}
                to={gedureTo}
                variant="outlined"
                size="large"
                startIcon={<GedureLogo iconOnly variant="sobre-oscuro" height={17} decorative />}
                sx={{
                  color: "#FFFFFF",
                  bgcolor: "rgba(255, 255, 255, 0.06)",
                  borderColor: "rgba(255, 255, 255, 0.36)",
                  "&:hover": {
                    borderColor: "#FFFFFF",
                    bgcolor: "rgba(255, 255, 255, 0.14)",
                  },
                }}
              >
                {gedureLabel}
              </Button>
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={3}
            useFlexGap
            sx={{
              flexWrap: "wrap",
              borderTop: "1px solid rgba(255, 255, 255, 0.16)",
              pt: 2,
              fontSize: 13,
              color: "rgba(245, 247, 250, 0.8)",
            }}
          >
            <span>
              <strong>{YEARS_FOUNDED} años</strong> en {SCHOOL.city}
            </span>
            <span>
              <strong>3 menciones</strong> técnicas (1.º a 6.º)
            </span>
            <span>
              <strong>Convenio</strong> Iglesia – Estado
            </span>
          </Stack>
        </Box>

        <Box sx={{ position: "relative", bgcolor: "background.paper", overflow: "hidden", minHeight: { xs: 280, md: "100%" } }}>
          <Box
            component="img"
            src={facade}
            alt={`Fachada principal de la ${SCHOOL.name}`}
            width={1600}
            height={1200}
            fetchPriority="high"
            decoding="async"
            sx={{ display: "block", width: "100%", height: "100%", minHeight: { xs: 280, md: 520 }, objectFit: "cover" }}
          />
          <Box
            sx={{
              position: "absolute",
              left: 20,
              bottom: 20,
              right: { xs: 20, sm: "auto" },
              bgcolor: "background.surface",
              color: "text.primary",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              px: 1.75,
              py: 1.25,
              fontSize: 12.5,
            }}
          >
            <strong>{SCHOOL.address.street}</strong> · Frente a la Plaza Mariño de {SCHOOL.city}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
