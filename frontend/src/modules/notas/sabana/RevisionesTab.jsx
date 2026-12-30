import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { ESTADO_PENDIENTE_META } from "../../academico/academicoLabels";
import { useGetRevisionesSeccionQuery } from "../notasApi";
import {
  NOTA_MINIMA_APROBATORIA,
  formatCedula,
  formatNombreEstudiante,
} from "../notasLabels";
import { MomentoPendienteDialog, RevisionFormaDialog } from "./RevisionDialogs";

const fmtNum = (n) => (n != null ? String(n).padStart(2, "0") : "—");

/**
 * Pestaña «Revisión y pendientes» (Media Técnica):
 * registra 1.ª y 2.ª forma de revisión y momentos `1..4` de materias pendientes.
 */
export default function RevisionesTab({ seccionId }) {
  const [revTarget, setRevTarget] = useState(null);
  const [momentoTarget, setMomentoTarget] = useState(null);

  const can = useCanAccess();
  const canUpdateRev = can({ permission: "notas.revision.update" });

  const { data, isLoading, isError, refetch } = useGetRevisionesSeccionQuery(seccionId);

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={130} />
        <Skeleton variant="rounded" height={130} />
      </Stack>
    );
  }

  if (isError || !data) {
    return <LoadError title="No se pudieron cargar las revisiones y pendientes" onRetry={refetch} />;
  }

  const editable = canUpdateRev && !data.periodo_cerrado;
  const estudiantes = data.estudiantes ?? [];

  if (estudiantes.length === 0) {
    return (
      <EmptyState
        icon={CheckCircleOutlinedIcon}
        title="Sin materias en revisión ni pendientes"
        text="Ningún estudiante de esta sección presenta materias reprobadas (< 10) ni materias pendientes registradas."
      />
    );
  }

  return (
    <Stack spacing={2}>
      {data.periodo_cerrado && (
        <Alert severity="info">
          El periodo escolar está cerrado. Las revisiones y materias pendientes están en solo lectura.
        </Alert>
      )}

      {estudiantes.map((est, idx) => (
        <Box
          key={est.inscripcion_id}
          sx={{
            p: 2.25,
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.surface",
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {est.numero_lista ?? idx + 1}. {formatNombreEstudiante(est.estudiante)}
          </Typography>
          <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
            {formatCedula(est.estudiante)}
          </Typography>

          {est.materias_revision.length > 0 && (
            <Stack spacing={1.25} sx={{ mt: 2 }}>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Materias en revisión (promedio &lt; 10)
              </Typography>
              {est.materias_revision.map((item) => {
                const f1 = item.forma_1;
                const f2 = item.forma_2;
                const puedeForma2 = Boolean(f1 && f1.nota_numerica < NOTA_MINIMA_APROBATORIA);

                return (
                  <Stack
                    key={item.materia.id}
                    direction={{ xs: "column", md: "row" }}
                    spacing={1.5}
                    sx={{
                      p: 1.5,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                      alignItems: { md: "center" },
                      justifyContent: "space-between",
                    }}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {item.materia.nombre}
                        </Typography>
                        <Chip
                          size="small"
                          label={`Prom: ${fmtNum(item.promedio_final)}`}
                          color="error"
                          variant="outlined"
                        />
                        {f1 && (
                          <Chip
                            size="small"
                            label={`1.ª forma: ${fmtNum(f1.nota_numerica)}`}
                            color={f1.nota_numerica >= NOTA_MINIMA_APROBATORIA ? "success" : "warning"}
                          />
                        )}
                        {f2 && (
                          <Chip
                            size="small"
                            label={`2.ª forma: ${fmtNum(f2.nota_numerica)}`}
                            color={f2.nota_numerica >= NOTA_MINIMA_APROBATORIA ? "success" : "error"}
                          />
                        )}
                        <Chip
                          size="small"
                          label={`Def: ${fmtNum(item.definitiva)}`}
                          color={item.aprobada ? "success" : "error"}
                          variant="outlined"
                        />
                      </Stack>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5 }}>
                        L1: {fmtNum(item.lapsos?.[1] ?? item.lapsos?.["1"])} · L2: {fmtNum(item.lapsos?.[2] ?? item.lapsos?.["2"])} · L3: {fmtNum(item.lapsos?.[3] ?? item.lapsos?.["3"])}
                      </Typography>
                    </Box>

                    {editable && (
                      <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap", rowGap: 0.75 }}>
                        <Button
                          size="small"
                          variant={f1 ? "outlined" : "contained"}
                          onClick={() =>
                            setRevTarget({
                              inscripcionId: est.inscripcion_id,
                              estudiante: est.estudiante,
                              materia: item.materia,
                              forma: 1,
                              actual: f1,
                            })
                          }
                        >
                          {f1 ? "Editar 1.ª forma" : "Cargar 1.ª forma"}
                        </Button>

                        {puedeForma2 && (
                          <Button
                            size="small"
                            variant={f2 ? "outlined" : "contained"}
                            color="warning"
                            onClick={() =>
                              setRevTarget({
                                inscripcionId: est.inscripcion_id,
                                estudiante: est.estudiante,
                                materia: item.materia,
                                forma: 2,
                                actual: f2,
                              })
                            }
                          >
                            {f2 ? "Editar 2.ª forma" : "Cargar 2.ª forma"}
                          </Button>
                        )}
                      </Stack>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          )}

          {est.materias_revision.length > 0 && est.materias_pendientes.length > 0 && (
            <Divider sx={{ my: 2 }} />
          )}

          {est.materias_pendientes.length > 0 && (
            <Stack spacing={1.25} sx={{ mt: est.materias_revision.length > 0 ? 0 : 2 }}>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Materias pendientes (momentos 1–4)
              </Typography>
              {est.materias_pendientes.map((mp) => {
                const estadoMeta = ESTADO_PENDIENTE_META[mp.estado] ?? { label: mp.estado, color: "default" };
                const momentosUsados = new Set((mp.evaluaciones ?? []).map((e) => e.momento));
                const siguienteMomento = [1, 2, 3, 4].find((m) => !momentosUsados.has(m)) ?? null;

                return (
                  <Stack
                    key={mp.id}
                    direction={{ xs: "column", md: "row" }}
                    spacing={1.5}
                    sx={{
                      p: 1.5,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                      alignItems: { md: "center" },
                      justifyContent: "space-between",
                    }}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {mp.materia.nombre}
                        </Typography>
                        {mp.grado_origen && (
                          <Typography variant="caption" color="textSecondary">
                            ({mp.grado_origen})
                          </Typography>
                        )}
                        <Chip size="small" label={estadoMeta.label} color={estadoMeta.color} />
                      </Stack>
                      <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: "wrap", rowGap: 0.5 }}>
                        {(mp.evaluaciones ?? []).length === 0 ? (
                          <Typography variant="caption" color="textSecondary">
                            Sin momentos evaluados aún.
                          </Typography>
                        ) : (
                          mp.evaluaciones.map((ev) => (
                            <Chip
                              key={ev.id}
                              size="small"
                              variant="outlined"
                              color={ev.nota_numerica >= NOTA_MINIMA_APROBATORIA ? "success" : "error"}
                              label={`M${ev.momento}: ${fmtNum(ev.nota_numerica)}`}
                            />
                          ))
                        )}
                      </Stack>
                    </Box>

                    {editable && mp.estado === "pendiente" && siguienteMomento && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() =>
                          setMomentoTarget({
                            estudiante: est.estudiante,
                            pendiente: mp,
                            momento: siguienteMomento,
                          })
                        }
                        sx={{ flexShrink: 0 }}
                      >
                        Registrar momento {siguienteMomento}
                      </Button>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          )}
        </Box>
      ))}

      <RevisionFormaDialog
        open={Boolean(revTarget)}
        target={revTarget}
        seccionId={seccionId}
        onClose={() => setRevTarget(null)}
      />

      <MomentoPendienteDialog
        open={Boolean(momentoTarget)}
        target={momentoTarget}
        seccionId={seccionId}
        onClose={() => setMomentoTarget(null)}
      />
    </Stack>
  );
}
