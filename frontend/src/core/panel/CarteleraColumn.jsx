import { Link as RouterLink } from "react-router-dom";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";

import { useIsDesktop } from "../../hooks/theme/useIsDesktop";
import {
  useGetCarteleraComunicadosQuery,
  useGetCarteleraNoticiasQuery,
} from "../../modules/comunicacion/api/comunicacionApi";

export const DESKTOP_LIMIT = 5;
export const MOBILE_LIMIT = 3;

const quietLinkSx = {
  color: "inherit",
  textDecorationLine: "none",
  "&:hover": { textDecorationLine: "underline" },
  "&:focus-visible": {
    outline: "2px solid",
    outlineColor: "primary.main",
    outlineOffset: 2,
  },
};

const clampTwoLinesSx = {
  mt: 0.25,
  overflowWrap: "anywhere",
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
};

const visuallyHiddenSx = {
  position: "absolute",
  width: "1px",
  height: "1px",
  p: 0,
  m: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};

/** Limpia sintaxis básica de Markdown y devuelve un extracto plano corto. */
function plainSummary(markdown, max = 110) {
  if (!markdown) return "";
  const cleaned = String(markdown)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[#*_>`]+/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

function UnreadDot({ urgent = false }) {
  return (
    <>
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: "inline-block",
          width: 8,
          height: 8,
          mr: 1,
          borderRadius: "50%",
          bgcolor: urgent ? "error.main" : "primary.main",
          verticalAlign: "middle",
        }}
      />
      <Box component="span" sx={visuallyHiddenSx}>
        Sin leer
      </Box>
    </>
  );
}

/**
 * Columna editorial minimalista de la cartelera institucional en Inicio:
 * en escritorio ocupa el tercio derecho desde arriba (5 comunicados) y en
 * móvil queda debajo del contenido principal (3 comunicados).
 */
export default function CarteleraColumn() {
  const isDesktop = useIsDesktop();
  const comQuery = useGetCarteleraComunicadosQuery({
    per_page: isDesktop ? DESKTOP_LIMIT : MOBILE_LIMIT,
  });
  const notQuery = useGetCarteleraNoticiasQuery({ per_page: 3 });

  const comunicados = comQuery.data?.data ?? [];
  const noticias = notQuery.data?.data ?? [];

  let comunicadosBody;
  if (comQuery.isLoading) {
    comunicadosBody = (
      <Typography variant="body2" color="textSecondary" role="status" sx={{ mt: 2 }}>
        Cargando comunicados…
      </Typography>
    );
  } else if (comQuery.isError && comunicados.length === 0) {
    comunicadosBody = (
      <Typography variant="body2" color="textSecondary" role="alert" sx={{ mt: 2 }}>
        No se pudieron cargar los comunicados.{" "}
        <MuiLink
          component="button"
          type="button"
          variant="body2"
          onClick={() => comQuery.refetch()}
          sx={{ verticalAlign: "baseline" }}
        >
          Reintentar
        </MuiLink>
      </Typography>
    );
  } else if (comunicados.length === 0) {
    comunicadosBody = (
      <Typography variant="body2" color="textSecondary" role="status" sx={{ mt: 2 }}>
        Todavía no hay comunicados
      </Typography>
    );
  } else {
    comunicadosBody = comunicados.map((item) => {
      const summary = plainSummary(item.cuerpo);
      return (
        <Box key={item.id} sx={{ mt: 2, minWidth: 0 }}>
          <Typography variant="body1" sx={{ overflowWrap: "anywhere", lineHeight: 1.35 }}>
            {!item.leido_at && <UnreadDot urgent={item.prioridad === "urgente"} />}
            <MuiLink component={RouterLink} to={`/gedure/cartelera?comunicado=${item.id}`} sx={quietLinkSx}>
              <strong>{item.titulo}</strong>
            </MuiLink>
          </Typography>
          {summary && (
            <Typography variant="body2" color="textSecondary" sx={clampTwoLinesSx}>
              {summary}
            </Typography>
          )}
        </Box>
      );
    });
  }

  return (
    <Box component="section" aria-labelledby="cartelera-hub-titulo" data-tour="panel-cartelera" sx={{ minWidth: 0 }}>
      <Typography
        id="cartelera-hub-titulo"
        variant="h6"
        component="h2"
        color="textSecondary"
        sx={{ letterSpacing: "0.24em", textTransform: "uppercase", fontSize: 13 }}
      >
        Comunicados
      </Typography>
      <Divider sx={{ my: 1 }} />
      {comunicadosBody}

      {noticias.length > 0 && (
        <>
          <Divider sx={{ my: 2.5 }} />
          <Typography
            variant="h6"
            component="h2"
            color="textSecondary"
            sx={{ letterSpacing: "0.24em", textTransform: "uppercase", fontSize: 13 }}
          >
            Noticias
          </Typography>
          <Divider sx={{ my: 1 }} />
          {noticias.map((item) => (
            <Box key={item.slug} sx={{ mt: 2, minWidth: 0 }}>
              <Typography variant="body1" sx={{ overflowWrap: "anywhere", lineHeight: 1.35 }}>
                <MuiLink
                  component={RouterLink}
                  to={`/gedure/cartelera?tab=noticias&noticia=${encodeURIComponent(item.slug)}`}
                  sx={quietLinkSx}
                >
                  <strong>{item.titulo}</strong>
                </MuiLink>
              </Typography>
              {item.extracto && (
                <Typography variant="body2" color="textSecondary" sx={clampTwoLinesSx}>
                  {item.extracto}
                </Typography>
              )}
            </Box>
          ))}
        </>
      )}

      <Typography variant="body2" sx={{ mt: 2.5 }}>
        <MuiLink component={RouterLink} to="/gedure/cartelera" color="textSecondary" underline="hover">
          Ver cartelera
        </MuiLink>
      </Typography>
    </Box>
  );
}
