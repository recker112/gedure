import { useState } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import SectionLabel from "../../components/ui/SectionLabel";
import { ESTADO_PENDIENTE_META, ESTADO_PERIODO_META } from "../academico/academicoLabels";
import { LAPSO_HASTA_LABELS } from "../documentos/documentosLabels";
import { NOTA_LITERAL_META, NOTA_MINIMA_APROBATORIA } from "../notas/notasLabels";
import { useGetMiEstudianteNotasQuery } from "./misEstudiantesApi";
import MorosidadAvisoCard from "./MorosidadAvisoCard";

const fmtNum = (val) => (val != null ? String(val).padStart(2, "0") : "—");

/**
 * Vista de calificaciones para el representante (`/mis-estudiantes/:id/notas`),
 * adaptada a Media Técnica (tabla 1–20 + revisiones + pendientes) y Primaria
 * (literales A–E + descripciones + apreciación final anual).
 */
export default function MiEstudianteNotasSection({ estudianteId }) {
  const [periodoId, setPeriodoId] = useState("");
  const { data, isLoading, isError, refetch } = useGetMiEstudianteNotasQuery({
    id: estudianteId,
    ...(periodoId ? { periodo_escolar_id: Number(periodoId) } : {}),
  });

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton width={240} height={40} />
        <Skeleton variant="rounded" height={220} />
      </Stack>
    );
  }

  if (isError || !data) {
    return <LoadError title="No se pudieron cargar las calificaciones" onRetry={refetch} />;
  }

  const {
    periodos = [],
    inscripcion,
    boleta_publicada: boletaPublicada,
    bloqueo_morosidad: bloqueoMorosidad,
    materias = [],
    materias_pendientes: pendientes = [],
    final_primaria: finalPrimaria,
  } = data;

  if (!inscripcion) {
    return (
      <EmptyState
        icon={GradingOutlinedIcon}
        title="Sin inscripciones académicas"
        text="Cuando el estudiante sea inscrito en un periodo escolar aparecerán aquí sus calificaciones."
      />
    );
  }

  const esNumerica = inscripcion.escala === "numerica";

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.25 }}>Periodo y sección</SectionLabel>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {inscripcion.grado} {inscripcion.letra} · {inscripcion.plan}
            </Typography>
            {boletaPublicada && (
              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={`Publicado hasta ${LAPSO_HASTA_LABELS[boletaPublicada.lapso_hasta] ?? `${boletaPublicada.lapso_hasta}.º lapso`}`}
              />
            )}
          </Stack>
        </Box>

        {periodos.length > 0 && (
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 230 } }}>
            <InputLabel id="mi-est-periodo-label">Periodo escolar</InputLabel>
            <Select
              labelId="mi-est-periodo-label"
              label="Periodo escolar"
              value={inscripcion.periodo_escolar_id}
              onChange={(e) => setPeriodoId(String(e.target.value))}
            >
              {periodos.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado}
                  {p.boleta_publicada === false ? " · Sin publicar" : ""})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Stack>

      {bloqueoMorosidad?.bloqueada ? (
        <MorosidadAvisoCard bloqueo={bloqueoMorosidad} />
      ) : boletaPublicada === null ? (
        <EmptyState
          icon={PictureAsPdfOutlinedIcon}
          title="Calificaciones pendientes de publicación"
          text="Las calificaciones de este periodo estarán disponibles en cuanto el plantel publique la boleta."
        />
      ) : esNumerica ? (
        <TableContainer
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.surface",
            overflowX: "auto",
          }}
        >
          <Table size="small" aria-label="Calificaciones del estudiante">
            <TableHead
              sx={{
                "& th": {
                  fontSize: 11.5,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "text.secondary",
                  whiteSpace: "nowrap",
                },
              }}
            >
              <TableRow>
                <TableCell>Materia</TableCell>
                <TableCell align="center" sx={{ width: 72 }}>L1</TableCell>
                <TableCell align="center" sx={{ width: 72 }}>L2</TableCell>
                <TableCell align="center" sx={{ width: 72 }}>L3</TableCell>
                <TableCell align="center" sx={{ width: 80 }}>Prom.</TableCell>
                <TableCell align="center" sx={{ width: 80 }}>Rev.</TableCell>
                <TableCell align="center" sx={{ width: 84, fontWeight: 700 }}>Def.</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {materias.map((mat) => {
                const lapsos = mat.lapsos ?? {};
                const rev = mat.revision_2 ?? mat.revision_1 ?? null;
                const def = mat.definitiva ?? null;

                return (
                  <TableRow key={mat.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {mat.nombre}
                      </Typography>
                      {mat.es_pasantia && <Chip label="Pasantía" size="small" color="secondary" sx={{ mt: 0.5 }} />}
                    </TableCell>
                    <TableCell align="center" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[1] ?? lapsos["1"])}
                    </TableCell>
                    <TableCell align="center" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[2] ?? lapsos["2"])}
                    </TableCell>
                    <TableCell align="center" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(lapsos[3] ?? lapsos["3"])}
                    </TableCell>
                    <TableCell align="center" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(mat.promedio_final)}
                    </TableCell>
                    <TableCell align="center" sx={{ color: "warning.main", fontVariantNumeric: "tabular-nums" }}>
                      {fmtNum(rev)}
                    </TableCell>
                    <TableCell
                      align="center"
                      sx={{
                        fontWeight: 700,
                        fontVariantNumeric: "tabular-nums",
                        color:
                          def === null
                            ? "text.secondary"
                            : def >= NOTA_MINIMA_APROBATORIA
                              ? "success.main"
                              : "error.main",
                      }}
                    >
                      {fmtNum(def)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Stack spacing={2}>
          {finalPrimaria && (
            <Box
              sx={{
                p: 2.25,
                border: 1,
                borderColor: "primary.main",
                borderRadius: 1.5,
                bgcolor: "background.surface",
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                <SectionLabel>Calificación final anual</SectionLabel>
                <Chip
                  size="small"
                  color={NOTA_LITERAL_META[finalPrimaria.nota_literal]?.color ?? "primary"}
                  label={NOTA_LITERAL_META[finalPrimaria.nota_literal]?.label ?? `Literal ${finalPrimaria.nota_literal}`}
                />
              </Stack>
              <Typography variant="body2">{finalPrimaria.apreciacion_final}</Typography>
            </Box>
          )}

          {materias.map((mat) => (
            <Box
              key={mat.id}
              sx={{
                p: 2,
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                bgcolor: "background.surface",
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                {mat.nombre}
              </Typography>
              <Stack spacing={1.25} divider={<Divider flexItem />}>
                {[1, 2, 3].map((num) => {
                  const nota = mat.lapsos?.[num] ?? mat.lapsos?.[String(num)];
                  const litMeta = nota?.nota_literal ? NOTA_LITERAL_META[nota.nota_literal] : null;
                  return (
                    <Box key={num}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 700 }}>
                          {num}.º Lapso
                        </Typography>
                        {litMeta ? (
                          <Chip size="small" color={litMeta.color} label={litMeta.label} />
                        ) : (
                          <Chip size="small" variant="outlined" label="Sin cargar" />
                        )}
                      </Stack>
                      <Typography variant="body2" color={nota?.descripcion ? "text.primary" : "text.secondary"}>
                        {nota?.descripcion || "Aún sin descripción publicada."}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}

      {boletaPublicada !== null && pendientes.length > 0 && (
        <Box>
          <SectionLabel sx={{ mb: 1 }}>Materias pendientes</SectionLabel>
          <Stack spacing={1.25}>
            {pendientes.map((mp) => {
              const estadoMeta = ESTADO_PENDIENTE_META[mp.estado] ?? { label: mp.estado, color: "default" };
              return (
                <Box
                  key={mp.id}
                  sx={{
                    p: 1.75,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1.25,
                    bgcolor: "background.surface",
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {mp.materia}
                    </Typography>
                    {mp.grado_origen && (
                      <Typography variant="caption" color="textSecondary">
                        ({mp.grado_origen})
                      </Typography>
                    )}
                    <Chip size="small" label={estadoMeta.label} color={estadoMeta.color} />
                  </Stack>
                  {(mp.evaluaciones ?? []).length > 0 && (
                    <Stack direction="row" spacing={0.75} sx={{ mt: 1, flexWrap: "wrap", rowGap: 0.5 }}>
                      {mp.evaluaciones.map((ev) => (
                        <Chip
                          key={ev.momento}
                          size="small"
                          variant="outlined"
                          color={ev.nota_numerica >= NOTA_MINIMA_APROBATORIA ? "success" : "error"}
                          label={`Momento ${ev.momento}: ${fmtNum(ev.nota_numerica)}`}
                        />
                      ))}
                    </Stack>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
