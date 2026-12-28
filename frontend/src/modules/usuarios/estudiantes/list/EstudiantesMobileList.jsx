/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import MarbeteTag from "../../../../components/ui/MarbeteTag";

/**
 * Module
 */
import { formatInscripcionActual } from "../../../academico/academicoLabels";
import { ESTADO_ESTUDIANTE_BY_VALUE, PARENTESCO_LABELS, fullNameOf } from "../estudianteLabels";

/**
 * Lista móvil de estudiantes separada por filetes sobre el lienzo.
 */
export default function EstudiantesMobileList({ items, selectedId, onSelect }) {
  return (
    <Box sx={{ borderTop: 1, borderColor: "text.primary" }}>
      {items.map((estudiante) => {
        const nombre = fullNameOf(estudiante);
        const highlighted = selectedId === estudiante.id;
        const holeColor = highlighted ? "primary.light" : "background.default";
        const principal = (estudiante.representantes ?? []).find((r) => r.principal) ?? null;
        const totalReps = (estudiante.representantes ?? []).length;
        const estadoCfg = ESTADO_ESTUDIANTE_BY_VALUE[estudiante.estado] ?? { label: estudiante.estado, color: "default" };
        const seccionActual = formatInscripcionActual(estudiante.inscripcion_actual);

        return (
          <Box
            key={estudiante.id}
            onClick={() => onSelect(estudiante)}
            sx={{
              cursor: "pointer",
              py: 2,
              px: 1.5,
              borderBottom: 1,
              borderBottomColor: "divider",
              borderLeft: 3,
              borderLeftStyle: "solid",
              borderLeftColor: highlighted ? "primary.main" : "transparent",
              bgcolor: highlighted ? "primary.light" : "transparent",
              "&:hover": { bgcolor: highlighted ? "primary.light" : "action.hover" },
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}>
              <Box sx={{ minWidth: 0 }}>
                <ButtonBase
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(estudiante);
                  }}
                  sx={{ textAlign: "left", display: "block", fontWeight: 700, fontSize: 15, color: "text.primary" }}
                >
                  {nombre}
                </ButtonBase>
                <Typography variant="caption" color="textSecondary" component="p" sx={{ fontFamily: "monospace" }}>
                  {estudiante.nacionalidad}-{estudiante.cedula} · {estudiante.edad} años
                </Typography>
                {seccionActual && (
                  <Typography variant="caption" color="primary" component="p" sx={{ fontWeight: 500 }}>
                    {seccionActual}
                  </Typography>
                )}
              </Box>
              <Chip size="small" label={estadoCfg.label} color={estadoCfg.color} variant="outlined" />
            </Stack>

            {principal ? (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography variant="caption" color="textSecondary">
                  {principal.name}
                </Typography>
                <MarbeteTag color="default" variant="soft" holeColor={holeColor}>
                  {PARENTESCO_LABELS[principal.parentesco] ?? principal.parentesco}
                </MarbeteTag>
              </Stack>
            ) : (
              <Chip
                size="small"
                label={totalReps === 0 ? "Sin representante" : "Sin principal"}
                color="warning"
                variant="outlined"
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}
