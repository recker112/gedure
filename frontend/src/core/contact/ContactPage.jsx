/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import MailOutlineIcon from "@mui/icons-material/MailOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

/**
 * Components
 */
import PageHeader from "../../components/ui/PageHeader";
import SectionLabel from "../../components/ui/SectionLabel";
import useTitleHook from "../../hooks/utils/useTitleHook";
import ContactForm from "./ContactForm";
import { MAPS_URL, osmEmbedUrl, SCHOOL } from "../../school";

const SOON = "Próximamente";

function InfoRow({ Icon, title, children }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 1.5, borderBottom: 1, borderColor: "divider" }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          flex: "none",
          borderRadius: 1,
          display: "grid",
          placeItems: "center",
          bgcolor: "background.paper",
          color: "primary.main",
          border: 1,
          borderColor: "divider",
        }}
      >
        <Icon fontSize="small" aria-hidden />
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h3" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="textSecondary" component="div" sx={{ mt: 0.25 }}>
          {children}
        </Typography>
      </Box>
    </Stack>
  );
}

export default function ContactPage() {
  useTitleHook("Contacto");
  const { address, contact } = SCHOOL;

  return (
    <>
      <PageHeader
        eyebrow="Contáctanos"
        title="Contacto"
        description="¿Tienes dudas sobre inscripciones, horarios o trámites? Escríbenos o visítanos en Turmero."
      />

      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Grid container spacing={{ xs: 4, md: 5 }}>
          <Grid size={{ xs: 12, md: 5 }} component="section" aria-labelledby="donde-titulo">
            <SectionLabel>Ubicación y horario</SectionLabel>
            <Typography id="donde-titulo" variant="h4" component="h2" sx={{ pb: 1.5, borderBottom: 1, borderColor: "text.primary" }}>
              Dónde estamos
            </Typography>
            <Box component="address" sx={{ fontStyle: "normal" }}>
              <InfoRow Icon={PlaceOutlinedIcon} title="Dirección">
                {address.street}, {SCHOOL.city}
                <br />
                {address.parish}, {address.municipality}
                <br />
                {address.state}
              </InfoRow>
              <InfoRow Icon={PhoneOutlinedIcon} title="Teléfono">
                {contact.phone ? (
                  <Link href={`tel:+58${contact.phone.replace(/^0/, "").replace(/\D/g, "")}`} color="inherit" underline="hover">
                    {contact.phone}
                  </Link>
                ) : (
                  SOON
                )}
              </InfoRow>
              <InfoRow Icon={MailOutlineIcon} title="Correo">
                {contact.email ?? SOON}
              </InfoRow>
              <InfoRow Icon={ScheduleOutlinedIcon} title="Horario de atención">
                {contact.schedule ?? SOON}
              </InfoRow>
            </Box>

            <Box component="dl" sx={{ mt: 3, display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 2, rowGap: 0.75, fontSize: 14 }}>
              {address.references.map(({ label, value }) => (
                <Box key={label} sx={{ display: "contents" }}>
                  <Typography component="dt" variant="body2" sx={{ fontWeight: 600 }}>
                    {label}
                  </Typography>
                  <Typography component="dd" variant="body2" color="textSecondary" sx={{ m: 0 }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Box
              sx={{
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Box
                component="iframe"
                title={`Mapa de la ubicación de ${SCHOOL.shortName}`}
                src={osmEmbedUrl(SCHOOL.coords)}
                loading="lazy"
                referrerPolicy="no-referrer"
                sx={{ display: "block", width: "100%", height: { xs: 300, md: 390 }, border: 0, bgcolor: "action.hover" }}
              />
              <Box
                sx={{
                  px: 2.5,
                  py: 1.75,
                  borderTop: 1,
                  borderColor: "divider",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="body2" color="textSecondary">
                  Plaza Mariño de Turmero
                </Typography>
                <Button href={MAPS_URL} target="_blank" rel="noopener noreferrer" size="small" variant="outlined" endIcon={<OpenInNewIcon />}>
                  Abrir en Google Maps
                </Button>
              </Box>
            </Box>
          </Grid>
        </Grid>

        <Box
          component="section"
          aria-labelledby="mensaje-titulo"
          sx={{
            mt: { xs: 5, md: 7 },
            p: { xs: 3, md: 5 },
            bgcolor: "background.surface",
            border: 1,
            borderColor: "divider",
            borderLeft: 4,
            borderLeftColor: "primary.main",
            borderRadius: 1,
          }}
        >
          <SectionLabel>Secretaría en línea</SectionLabel>
          <Typography id="mensaje-titulo" variant="h4" component="h2">
            Envíanos un mensaje
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.75, mb: 3 }}>
            Te responderemos al correo que indiques.
          </Typography>
          <ContactForm />
        </Box>
      </Container>
    </>
  );
}
