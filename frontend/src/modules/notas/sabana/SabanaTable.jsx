import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  NOTA_LITERAL_META,
  NOTA_MINIMA_APROBATORIA,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";

const fmtNum = (val) => (val != null ? String(val).padStart(2, "0") : "—");

function LiteralBadge({ literal }) {
  if (!literal) return <Typography variant="caption" color="textSecondary">—</Typography>;
  const meta = NOTA_LITERAL_META[literal] ?? { label: literal, color: "default" };
  return (
    <Tooltip title={meta.label}>
      <Chip label={literal} size="small" color={meta.color} variant="outlined" sx={{ fontWeight: 700 }} />
    </Tooltip>
  );
}

/**
 * Sábana digital consolidada (estudiantes × materias × lapsos + definitiva/final)
 * con columna de estudiante fija durante el scroll horizontal.
 */
export default function SabanaTable({ sabana }) {
  const esNumerica = sabana.seccion.escala === "numerica";
  const materias = sabana.materias ?? [];
  const estudiantes = sabana.estudiantes ?? [];

  const stickyBase = {
    position: "sticky",
    bgcolor: "background.surface",
    zIndex: 2,
  };
  const studentColumnSx = {
    width: { xs: 132, sm: 200 },
    minWidth: { xs: 132, sm: 200 },
    maxWidth: { xs: 132, sm: 200 },
  };

  return (
    <TableContainer
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        overflowX: "auto",
      }}
    >
      <Table size="small" aria-label="Sábana digital de calificaciones">
        <TableHead>
          <TableRow>
            <TableCell
              rowSpan={2}
              sx={{
                ...stickyBase,
                left: 0,
                width: 44,
                zIndex: 4,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              #
            </TableCell>
            <TableCell
              rowSpan={2}
              sx={{
                ...stickyBase,
                left: 44,
                ...studentColumnSx,
                borderRight: 1,
                borderColor: "divider",
                zIndex: 4,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              Estudiante
            </TableCell>
            {materias.map((mat) => (
              <TableCell
                key={mat.id}
                colSpan={esNumerica ? 6 : 3}
                align="center"
                sx={{ borderRight: 1, borderColor: "divider", fontWeight: 700 }}
              >
                <Tooltip title={mat.nombre}>
                  <span>{mat.nombre_corto || mat.nombre}</span>
                </Tooltip>
              </TableCell>
            ))}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                minWidth: 140,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              {esNumerica ? "Resumen" : "Final anual"}
            </TableCell>
          </TableRow>

          <TableRow>
            {materias.map((mat) =>
              esNumerica ? (
                [
                  <TableCell key={`${mat.id}-l1`} align="center" sx={{ px: 0.75, fontSize: 11 }}>L1</TableCell>,
                  <TableCell key={`${mat.id}-l2`} align="center" sx={{ px: 0.75, fontSize: 11 }}>L2</TableCell>,
                  <TableCell key={`${mat.id}-l3`} align="center" sx={{ px: 0.75, fontSize: 11 }}>L3</TableCell>,
                  <TableCell key={`${mat.id}-pr`} align="center" sx={{ px: 0.75, fontSize: 11 }}>Prom</TableCell>,
                  <TableCell key={`${mat.id}-rv`} align="center" sx={{ px: 0.75, fontSize: 11 }}>Rev</TableCell>,
                  <TableCell
                    key={`${mat.id}-df`}
                    align="center"
                    sx={{ px: 0.75, fontSize: 11, fontWeight: 700, borderRight: 1, borderColor: "divider" }}
                  >
                    Def
                  </TableCell>,
                ]
              ) : (
                [
                  <TableCell key={`${mat.id}-l1`} align="center" sx={{ px: 0.75, fontSize: 11 }}>L1</TableCell>,
                  <TableCell key={`${mat.id}-l2`} align="center" sx={{ px: 0.75, fontSize: 11 }}>L2</TableCell>,
                  <TableCell
                    key={`${mat.id}-l3`}
                    align="center"
                    sx={{ px: 0.75, fontSize: 11, borderRight: 1, borderColor: "divider" }}
                  >
                    L3
                  </TableCell>,
                ]
              ),
            )}
          </TableRow>
        </TableHead>

        <TableBody>
          {estudiantes.map((fila, idx) => {
            const nombre = formatNombreEstudiante(fila.estudiante);
            const resumen = fila.resumen ?? {};

            return (
              <TableRow key={fila.inscripcion_id} hover>
                <TableCell sx={{ ...stickyBase, left: 0, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                  {fila.numero_lista ?? idx + 1}
                </TableCell>
                <TableCell
                  sx={{
                    ...stickyBase,
                    left: 44,
                      ...studentColumnSx,
                    borderRight: 1,
                    borderColor: "divider",
                  }}
                >
                    <Tooltip title={nombre}>
                      <Typography
                        variant="body2"
                        sx={{
                          display: "block",
                          maxWidth: { xs: 108, sm: 176 },
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontWeight: 600,
                        }}
                      >
                        {nombre}
                      </Typography>
                    </Tooltip>
                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                    {formatCedula(fila.estudiante)}
                  </Typography>
                </TableCell>

                {materias.map((mat) => {
                  const celda = fila.materias?.[mat.id] ?? fila.materias?.[String(mat.id)];
                  const lapsos = celda?.lapsos ?? {};

                  if (!esNumerica) {
                    return [
                      <TableCell key={`${mat.id}-1`} align="center" sx={{ px: 0.75 }}>
                        <LiteralBadge literal={lapsos[1] ?? lapsos["1"]} />
                      </TableCell>,
                      <TableCell key={`${mat.id}-2`} align="center" sx={{ px: 0.75 }}>
                        <LiteralBadge literal={lapsos[2] ?? lapsos["2"]} />
                      </TableCell>,
                      <TableCell
                        key={`${mat.id}-3`}
                        align="center"
                        sx={{ px: 0.75, borderRight: 1, borderColor: "divider" }}
                      >
                        <LiteralBadge literal={lapsos[3] ?? lapsos["3"]} />
                      </TableCell>,
                    ];
                  }

                  const revVal = celda?.revision_2 ?? celda?.revision_1 ?? null;
                  const defVal = celda?.definitiva ?? null;
                  const defColor =
                    defVal === null
                      ? "text.secondary"
                      : defVal >= NOTA_MINIMA_APROBATORIA
                        ? "success.main"
                        : "error.main";

                  return [
                    <TableCell key={`${mat.id}-1`} align="center" sx={{ px: 0.75, fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[1] ?? lapsos["1"])}
                    </TableCell>,
                    <TableCell key={`${mat.id}-2`} align="center" sx={{ px: 0.75, fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[2] ?? lapsos["2"])}
                    </TableCell>,
                    <TableCell key={`${mat.id}-3`} align="center" sx={{ px: 0.75, fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[3] ?? lapsos["3"])}
                    </TableCell>,
                    <TableCell key={`${mat.id}-p`} align="center" sx={{ px: 0.75, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(celda?.promedio_final)}
                    </TableCell>,
                    <TableCell key={`${mat.id}-r`} align="center" sx={{ px: 0.75, color: "warning.main", fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(revVal)}
                    </TableCell>,
                    <TableCell
                      key={`${mat.id}-d`}
                      align="center"
                      sx={{
                        px: 0.75,
                        fontWeight: 700,
                        color: defColor,
                        fontVariantNumeric: "tabular-nums",
                        borderRight: 1,
                        borderColor: "divider",
                      }}
                    >
                      {fmtNum(defVal)}
                    </TableCell>,
                  ];
                })}

                <TableCell align="center">
                  {esNumerica ? (
                    <Stack direction="row" spacing={0.5} sx={{ justifyContent: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                      <Chip label={`A: ${resumen.aprobadas ?? 0}`} size="small" color="success" variant="outlined" />
                      {(resumen.reprobadas ?? 0) > 0 && (
                        <Chip label={`R: ${resumen.reprobadas}`} size="small" color="error" variant="outlined" />
                      )}
                      {(resumen.materias_pendientes ?? []).filter((mp) => mp.estado === "pendiente").length > 0 && (
                        <Chip
                          label={`Pend: ${resumen.materias_pendientes.filter((mp) => mp.estado === "pendiente").length}`}
                          size="small"
                          color="warning"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  ) : resumen.final_primaria ? (
                    <LiteralBadge literal={resumen.final_primaria.nota_literal} />
                  ) : resumen.literal_sugerido ? (
                    <Tooltip title="Sugerido (sin confirmar)">
                      <Chip label={`Sug: ${resumen.literal_sugerido}`} size="small" variant="outlined" />
                    </Tooltip>
                  ) : (
                    <Typography variant="caption" color="textSecondary">—</Typography>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
