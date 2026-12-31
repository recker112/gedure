/**
 * React
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import YouTubeIcon from "@mui/icons-material/YouTube";

/**
 * Components
 */
import Crest from "../brand/Crest";
import GedureLogo from "../brand/GedureLogo";
import SectionLabel from "./SectionLabel";
import { loginItem, navItems } from "../menu/navItems";
import { MAPS_URL, SCHOOL } from "../../school";

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon, youtube: YouTubeIcon };

// Fuera del render: el año no cambia durante la visita.
const YEAR = new Date().getFullYear();

const linkSx = {
  color: "text.secondary",
  fontSize: 14,
  "&:hover": { color: "primary.main" },
};

/**
 * Pie editorial de la web pública (Variante 1): sobre `background.paper` con
 * filete superior nítido `1px solid text.primary`, 3 columnas y crédito con el
 * logotipo oficial de Gedure.
 */
export default function Footer() {
  const { address, contact } = SCHOOL;

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "background.paper",
        color: "text.primary",
        borderTop: 1,
        borderColor: "text.primary",
        pt: { xs: 5, md: 6 },
        pb: 3.5,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={{ xs: 4, md: 5 }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1.5 }}>
              <Crest height={46} decorative />
              <Box>
                <Typography sx={{ fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>
                  {SCHOOL.name}
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ fontSize: 13 }}>
                  {SCHOOL.motto}
                </Typography>
              </Box>
            </Stack>
            <Typography variant="body2" color="textSecondary" sx={{ maxWidth: 380, fontSize: 13.5 }}>
              Educar para la vida y para el trabajo desde {SCHOOL.founded}. {address.parish}, {address.state}.
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, sm: 5, md: 3 }}>
            <SectionLabel sx={{ mb: 1.5 }}>Navegación</SectionLabel>
            <Stack component="nav" aria-label="Enlaces del pie" spacing={1}>
              {navItems.map(({ label, to }) => (
                <Link key={to} component={RouterLink} to={to} sx={linkSx}>
                  {label}
                </Link>
              ))}
              <Link component={RouterLink} to={loginItem.to} sx={linkSx}>
                Gedure
              </Link>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, sm: 7, md: 4 }}>
            <SectionLabel sx={{ mb: 1.5 }}>Contacto</SectionLabel>
            <Stack spacing={0.85} component="address" sx={{ fontStyle: "normal", fontSize: 14, color: "text.secondary" }}>
              <Link href={MAPS_URL} target="_blank" rel="noopener noreferrer" sx={linkSx}>
                {address.street}, {SCHOOL.city}, {address.state}
              </Link>
              <span>{contact.schedule}</span>
              {contact.phone && (
                <Link href={`tel:+58${contact.phone.replace(/^0/, "").replace(/\D/g, "")}`} sx={linkSx}>
                  {contact.phone}
                </Link>
              )}
              {contact.email ? (
                <Link href={`mailto:${contact.email}`} sx={linkSx}>
                  {contact.email}
                </Link>
              ) : (
                <span>Correo: próximamente</span>
              )}
            </Stack>

            <Stack direction="row" spacing={0.5} sx={{ mt: 1.5, ml: -1 }}>
              {SCHOOL.socials.map(({ id, label, url }) => {
                const Icon = SOCIAL_ICONS[id];
                return url ? (
                  <IconButton key={id} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} size="small" color="inherit">
                    <Icon fontSize="small" />
                  </IconButton>
                ) : (
                  <Tooltip key={id} title={`${label}: próximamente`}>
                    <span>
                      <IconButton aria-label={`${label} (próximamente)`} size="small" disabled sx={{ "&.Mui-disabled": { color: "text.disabled" } }}>
                        <Icon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                );
              })}
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3.5 }} />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
        >
          <Typography variant="body2" color="textSecondary" sx={{ fontSize: 13 }}>
            © {YEAR} {SCHOOL.name}
          </Typography>
          <Link
            href={SCHOOL.gedureRepo}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              color: "text.secondary",
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              fontSize: 13,
              "&:hover": { color: "text.primary" },
            }}
          >
            <span>Desarrollado con</span>
            <GedureLogo height={20} decorative />
          </Link>
        </Stack>
      </Container>
    </Box>
  );
}
