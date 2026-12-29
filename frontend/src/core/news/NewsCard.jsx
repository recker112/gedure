/**
 * React
 */
import { Link } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import NewspaperOutlinedIcon from "@mui/icons-material/NewspaperOutlined";

/**
 * Components
 */
import MarbeteTag from "../../components/ui/MarbeteTag";
import { formatDateLong } from "../../components/utils/dates";
import { categoryColor, categoryLabel } from "./newsCategories";

/**
 * Portada de una noticia: muestra la imagen autorizada cuando existe o un
 * marco editorial plano cuando aún no se ha cargado fotografía.
 */
export function NewsCover({ src, alt = "", category, height = 180, priority = false }) {
  return (
    <Box
      aria-hidden={src ? undefined : true}
      sx={{
        height,
        position: "relative",
        display: "grid",
        placeItems: "center",
        bgcolor: "background.paper",
        color: "primary.main",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        overflow: "hidden",
      }}
    >
      {src ? (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading={priority ? undefined : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <NewspaperOutlinedIcon sx={{ fontSize: 44, opacity: 0.35 }} />
      )}
      {category && (
        <MarbeteTag
          color={categoryColor(category)}
          variant="soft"
          holeColor="background.paper"
          sx={{ position: "absolute", top: 14, left: 14 }}
        >
          {categoryLabel(category)}
        </MarbeteTag>
      )}
    </Box>
  );
}

/**
 * Tarjeta editorial plana de noticia: borde 1px, radio 8px, MarbeteTag por
 * categoría, portada opcional y hover sutil sin sombras.
 */
export default function NewsCard({ item, headingLevel = "h3" }) {
  const publishedAt = item.publicada_at ?? item.created_at;
  const label = categoryLabel(item.categoria);

  return (
    <Box
      component="article"
      sx={{
        height: "100%",
        minWidth: 0,
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        overflow: "hidden",
        transition: "border-color 0.18s ease, background-color 0.18s ease",
        "&:hover": {
          borderColor: "primary.main",
          bgcolor: "action.hover",
        },
      }}
    >
      <Box
        component={Link}
        to={`/noticias/${item.slug}`}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minWidth: 0,
          color: "inherit",
          textDecoration: "none",
        }}
      >
        {item.portada_url && (
          <Box
            component="img"
            src={item.portada_url}
            alt={item.titulo}
            loading="lazy"
            decoding="async"
            sx={{ width: "100%", height: 168, objectFit: "cover", display: "block", borderBottom: 1, borderColor: "divider" }}
          />
        )}

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25, p: 2.5, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
            <MarbeteTag color={categoryColor(item.categoria)} variant="soft" holeColor="background.surface">
              {label}
            </MarbeteTag>
            {publishedAt && (
              <Typography variant="caption" color="textSecondary" component="time" dateTime={publishedAt} sx={{ fontSize: 12.5 }}>
                {formatDateLong(publishedAt)}
              </Typography>
            )}
          </Box>

          <Typography variant="h6" component={headingLevel} sx={{ fontSize: 18, lineHeight: 1.3, overflowWrap: "anywhere" }}>
            {item.titulo}
          </Typography>

          <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14, lineHeight: 1.6, overflowWrap: "anywhere" }}>
            {item.extracto}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
