/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import MarbeteTag from "../../../../components/ui/MarbeteTag";
import { initialsOf } from "../../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { formatInscripcionActual } from "../../../academico/academicoLabels";
import { ESTADO_ESTUDIANTE_BY_VALUE, PARENTESCO_LABELS, fullNameOf } from "../estudianteLabels";

function principalOf(estudiante) {
  return (estudiante.representantes ?? []).find((r) => r.principal) ?? null;
}

/**
 * Tabla editorial de estudiantes en escritorio (sin caja/Paper).
 */
export default function EstudiantesTable({ items, selectedId, onSelect }) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de estudiantes"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
          "& th": {
            px: 1.5,
            py: 1.25,
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "text.secondary",
            borderBottom: 1,
            borderColor: "text.primary",
            whiteSpace: "nowrap",
          },
          "& td": {
            px: 1.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: "divider",
            verticalAlign: "middle",
          },
        }}
      >
        <thead>
          <tr>
            <th scope="col">Estudiante</th>
            <th scope="col">Edad</th>
            <th scope="col">Representante principal</th>
            <th scope="col" style={{ textAlign: "right" }}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {items.map((estudiante) => {
            const nombre = fullNameOf(estudiante);
            const highlighted = selectedId === estudiante.id;
            const holeColor = highlighted ? "primary.light" : "background.default";
            const principal = principalOf(estudiante);
            const totalReps = (estudiante.representantes ?? []).length;
            const estadoCfg = ESTADO_ESTUDIANTE_BY_VALUE[estudiante.estado] ?? { label: estudiante.estado, color: "default" };
            const seccionActual = formatInscripcionActual(estudiante.inscripcion_actual);

            return (
              <Box
                key={estudiante.id}
                component="tr"
                onClick={() => onSelect(estudiante)}
                sx={{
                  cursor: "pointer",
                  bgcolor: highlighted ? "primary.light" : "transparent",
                  borderLeft: 3,
                  borderLeftStyle: "solid",
                  borderLeftColor: highlighted ? "primary.main" : "transparent",
                  transition: "background-color 0.15s ease, border-color 0.15s ease",
                  "&:hover": {
                    bgcolor: highlighted ? "primary.light" : "action.hover",
                    borderLeftColor: highlighted ? "primary.main" : "divider",
                  },
                }}
              >
                <td>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <Avatar
                      aria-hidden
                      sx={{
                        width: 34,
                        height: 34,
                        fontSize: 12.5,
                        fontWeight: 700,
                        bgcolor: highlighted ? "primary.main" : "background.paper",
                        color: highlighted ? "primary.contrastText" : "primary.main",
                        border: 1,
                        borderColor: highlighted ? "primary.main" : "divider",
                      }}
                    >
                      {initialsOf(nombre)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <ButtonBase
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelect(estudiante);
                        }}
                        sx={{ textAlign: "left", display: "block", fontWeight: 600, fontSize: 14, color: "text.primary" }}
                      >
                        {nombre}
                      </ButtonBase>
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        {estudiante.nacionalidad}-{estudiante.cedula}
                      </Typography>
                      {seccionActual && (
                        <Typography variant="caption" color="primary" component="p" sx={{ fontWeight: 500 }}>
                          {seccionActual}
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </td>
                <td>
                  <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {estudiante.edad} años
                  </Typography>
                </td>
                <td>
                  {principal ? (
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {principal.name}
                      </Typography>
                      <MarbeteTag color="default" variant="soft" holeColor={holeColor}>
                        {PARENTESCO_LABELS[principal.parentesco] ?? principal.parentesco}
                      </MarbeteTag>
                      {totalReps > 1 && (
                        <Typography variant="caption" color="textSecondary">
                          +{totalReps - 1}
                        </Typography>
                      )}
                    </Stack>
                  ) : (
                    <Chip
                      size="small"
                      label={totalReps === 0 ? "Sin representante" : "Sin principal"}
                      color="warning"
                      variant="outlined"
                    />
                  )}
                </td>
                <td style={{ textAlign: "right" }}>
                  <Chip size="small" label={estadoCfg.label} color={estadoCfg.color} variant="outlined" />
                </td>
              </Box>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
