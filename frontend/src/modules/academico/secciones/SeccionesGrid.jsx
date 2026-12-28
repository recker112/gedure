/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChevronRightOutlinedIcon from "@mui/icons-material/ChevronRightOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";

/**
 * Module
 */
import { NIVEL_EDUCATIVO_META } from "../academicoLabels";

/**
 * Grilla de tarjetas de secciones clicables hacia `/gedure/academico/secciones/:id`.
 */
export default function SeccionesGrid({ secciones }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
        gap: 2,
      }}
    >
      {secciones.map((seccion) => {
        const nivel = NIVEL_EDUCATIVO_META[seccion.plan?.nivel] ?? { label: seccion.plan?.nivel ?? "", color: "default" };
        const excesoCupo = seccion.capacidad !== null && seccion.capacidad !== undefined && seccion.inscripciones_count > seccion.capacidad;
        const titulo = [seccion.grado?.nombre, seccion.letra].filter(Boolean).join(" ");

        return (
          <Box
            key={seccion.id}
            component={RouterLink}
            to={`/gedure/academico/secciones/${seccion.id}`}
            sx={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 1.5,
              p: 2.25,
              textDecoration: "none",
              color: "inherit",
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              bgcolor: "background.surface",
              transition: "border-color 140ms ease",
              "&:hover": { borderColor: "primary.main" },
            }}
          >
            <Stack spacing={1}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    {titulo}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" noWrap sx={{ mt: 0.25 }}>
                    {seccion.plan?.nombre}
                  </Typography>
                </Box>
                <ChevronRightOutlinedIcon fontSize="small" color="action" aria-hidden sx={{ mt: 0.25, flexShrink: 0 }} />
              </Stack>

              <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                {nivel.label && <Chip label={nivel.label} color={nivel.color} size="small" />}
                {seccion.codigo && (
                  <Chip
                    label={seccion.codigo}
                    size="small"
                    variant="outlined"
                    sx={{ fontFamily: "monospace" }}
                  />
                )}
                {!seccion.activa && <Chip label="Inactiva" size="small" variant="outlined" />}
                {excesoCupo && <Chip label="Cupo excedido" size="small" color="warning" />}
              </Stack>

              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", pt: 0.25 }}>
                <PersonOutlineOutlinedIcon fontSize="small" color="action" aria-hidden />
                <Typography variant="caption" color="textSecondary" noWrap>
                  {seccion.docente_guia ? `Guía: ${seccion.docente_guia.name}` : "Sin profesor guía"}
                </Typography>
              </Stack>
            </Stack>

            <Box>
              <Divider sx={{ mb: 1.25 }} />
              <Stack direction="row" spacing={1.5} sx={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                <Typography variant="caption" color={excesoCupo ? "warning.main" : "textSecondary"} sx={{ fontWeight: excesoCupo ? 600 : 400 }}>
                  {seccion.inscripciones_count === 1
                    ? "1 estudiante"
                    : `${seccion.inscripciones_count ?? 0} estudiantes`}
                  {seccion.capacidad ? ` / ${seccion.capacidad}` : ""}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {seccion.asignaciones_count ?? 0}/{seccion.pensum_count ?? 0} materias asignadas
                </Typography>
              </Stack>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
