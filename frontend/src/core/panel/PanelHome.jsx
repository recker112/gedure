/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";

/**
 * Components
 */
import EmptyState from "../../components/ui/EmptyState";
import Crest from "../../components/brand/Crest";
import SectionLabel from "../../components/ui/SectionLabel";
import MarbeteTag from "../../components/ui/MarbeteTag";
import useTitleHook from "../../hooks/utils/useTitleHook";
import { useSessionUser } from "../../hooks/auth/useSessionUser";
import { SCHOOL } from "../../school";
import CarteleraColumn from "./CarteleraColumn";
import PwaInstallBanner from "./PwaInstallBanner";
import { usePanelMenu } from "./usePanelMenu";

/** Primer nombre para el saludo ("María José Pérez" → "María"). */
const firstName = (name) => (name ?? "").trim().split(/\s+/)[0] ?? "";

/** Primera URL navegable de un módulo (incluyendo grupos anidados). */
function firstEntryUrl(entries) {
  for (const entry of entries ?? []) {
    if (entry.children) {
      const nested = firstEntryUrl(entry.children);
      if (nested) return nested;
    } else if (entry.url) {
      return entry.url;
    }
  }
  return "/gedure";
}

/** Cuenta las hojas navegables de un módulo. */
const countLeaves = (entries) =>
  (entries ?? []).reduce((total, entry) => total + (entry.children ? countLeaves(entry.children) : 1), 0);

/**
 * Inicio (Hub) del panel en estética editorial plana: saludo con escudo,
 * herramientas disponibles y columna minimalista de cartelera a la derecha en
 * escritorio (debajo en móvil).
 */
export default function PanelHome() {
  useTitleHook("Inicio");
  const { name, username } = useSessionUser();
  const sections = usePanelMenu().filter((mod) => !mod.disabled);

  return (
    <Grid container spacing={4}>
      <Grid size={{ xs: 12, md: 8 }} sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
          <Crest height={54} decorative />
          <Box sx={{ minWidth: 0 }}>
            <SectionLabel sx={{ mb: 0.5 }}>{SCHOOL.shortName} · Gedure</SectionLabel>
            <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 34 }, lineHeight: 1.12 }}>
              Hola, {firstName(name) || username}
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
              Te damos la bienvenida a la plataforma de gestión escolar de {SCHOOL.name}.
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 4, borderColor: "text.primary" }} />

        <PwaInstallBanner />

        {sections.length > 0 ? (
          <Box component="section" aria-labelledby="herramientas-titulo" data-tour="panel-herramientas">
            <SectionLabel id="herramientas-titulo" component="h2" sx={{ mb: 1.5 }}>
              Herramientas
            </SectionLabel>
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              {sections.map(({ key, title, icon: Icon, entries }) => {
                const count = countLeaves(entries);
                return (
                  <ButtonBase
                    key={key}
                    component={RouterLink}
                    to={firstEntryUrl(entries)}
                    sx={(theme) => ({
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      p: 2,
                      textAlign: "left",
                      borderLeft: "3px solid transparent",
                      borderBottom: 1,
                      borderBottomColor: "divider",
                      transition: theme.transitions.create(["border-color", "background-color"], {
                        duration: theme.transitions.duration.shorter,
                      }),
                      "&:hover, &.Mui-focusVisible": {
                        borderLeftColor: "primary.main",
                        bgcolor: "action.hover",
                      },
                    })}
                  >
                    <Stack direction="row" spacing={1.75} sx={{ alignItems: "center", minWidth: 0 }}>
                      {Icon && <Icon color="primary" aria-hidden />}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="h6" component="span" sx={{ display: "block", fontSize: 17 }}>
                          {title}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" component="span">
                          {count === 1 ? "1 sección" : `${count} secciones`}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                      <MarbeteTag color="primary" variant="soft" holeColor="background.default">
                        Activo
                      </MarbeteTag>
                      <ArrowForwardIcon fontSize="small" color="action" aria-hidden />
                    </Stack>
                  </ButtonBase>
                );
              })}
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              bgcolor: "background.surface",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
            }}
          >
            <EmptyState
              icon={DashboardOutlinedIcon}
              title="Aún no hay secciones disponibles para tu cuenta"
              text="Cuando el colegio active nuevas funciones en Gedure, aparecerán aquí y en el menú."
            />
          </Box>
        )}
      </Grid>

      <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
        <CarteleraColumn />
      </Grid>
    </Grid>
  );
}
