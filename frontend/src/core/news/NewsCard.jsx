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
import { categoryColor } from "./newsData";

/**
 * Portada editorial plana de ejemplo hasta que las noticias traigan fotografía.
 */
export function NewsCover({ category, height = 180 }) {
  return (
    <Box
      aria-hidden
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
      }}
    >
      <NewspaperOutlinedIcon sx={{ fontSize: 44, opacity: 0.35 }} />
      {category && (
        <MarbeteTag
          color={categoryColor(category)}
          variant="soft"
          holeColor="background.paper"
          sx={{ position: "absolute", top: 14, left: 14 }}
        >
          {category}
        </MarbeteTag>
      )}
    </Box>
  );
}

/**
 * Tarjeta editorial plana de noticia (estilo Variante 1 / AnnouncementCard):
 * borde 1px, radio 8px, MarbeteTag por categoría y hover sutil sin sombras.
 */
export default function NewsCard({ item, headingLevel = "h3" }) {
  return (
    <Box
      component="article"
      sx={{
        height: "100%",
        bgcolor: "background.surface",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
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
          gap: 1.25,
          height: "100%",
          p: 2.5,
          color: "inherit",
          textDecoration: "none",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          <MarbeteTag color={categoryColor(item.category)} variant="soft" holeColor="background.surface">
            {item.category}
          </MarbeteTag>
          <Typography variant="caption" color="textSecondary" component="time" dateTime={item.date} sx={{ fontSize: 12.5 }}>
            {formatDateLong(item.date)}
          </Typography>
        </Box>

        <Typography variant="h6" component={headingLevel} sx={{ fontSize: 18, lineHeight: 1.3 }}>
          {item.title}
        </Typography>

        <Typography variant="body2" color="textSecondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
          {item.excerpt}
        </Typography>
      </Box>
    </Box>
  );
}
