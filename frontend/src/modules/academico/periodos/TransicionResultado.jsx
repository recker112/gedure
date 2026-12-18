/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Resumen final tras ejecutar `POST /academico/periodos/:id/transicion`.
 */
export default function TransicionResultado({ resultado, periodoOrigen, periodoDestino, onReset }) {
  const processed = resultado.processed ?? [];
  const skipped = resultado.skipped ?? [];
  const failed = resultado.failed ?? [];
  const advertencias = resultado.advertencias ?? [];
  const lapsosSinCerrar = (periodoOrigen?.lapsos ?? []).filter((l) => l.estado !== "cerrado");
  const mostrarPasosCierre = periodoOrigen?.estado !== "cerrado" || periodoDestino?.estado === "borrador";

  const severity = failed.length > 0 ? (processed.length > 0 ? "warning" : "error") : "success";

  return (
    <Stack spacing={2.5}>
      <Alert severity={severity}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Transición hacia {periodoDestino?.nombre} completada
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          Procesadas: <strong>{processed.length}</strong> · Omitidas: <strong>{skipped.length}</strong> · Con error:{" "}
          <strong>{failed.length}</strong>
        </Typography>
      </Alert>

      {advertencias.length > 0 && (
        <Alert severity="warning">
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
            Advertencias de materias pendientes
          </Typography>
          <Stack spacing={0.25}>
            {advertencias.map((adv, idx) => (
              <Typography key={idx} variant="body2">
                {adv}
              </Typography>
            ))}
          </Stack>
        </Alert>
      )}

      {failed.length > 0 && (
        <Box sx={{ p: 2, border: 1, borderColor: "error.main", borderRadius: 1.25, bgcolor: "background.surface" }}>
          <Typography variant="subtitle2" color="error" sx={{ fontWeight: 700, mb: 1 }}>
            Inscripciones con error ({failed.length})
          </Typography>
          <Stack spacing={0.5}>
            {failed.map((f) => (
              <Typography key={f.inscripcion_id} variant="body2">
                Inscripción #{f.inscripcion_id}: {f.reason}
              </Typography>
            ))}
          </Stack>
        </Box>
      )}

      {mostrarPasosCierre && periodoOrigen && periodoDestino && (
        <Alert severity="info">
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
            Siguientes pasos para hacer el cambio de periodo
          </Typography>
          <Box component="ol" sx={{ m: 0, pl: 2.25 }}>
            {lapsosSinCerrar.length > 0 && (
              <Typography component="li" variant="body2">
                Cierra los lapsos pendientes de <strong>{periodoOrigen.nombre}</strong> (
                {lapsosSinCerrar.map((l) => l.nombre).join(", ")}).
              </Typography>
            )}
            {periodoOrigen.estado !== "cerrado" && (
              <Typography component="li" variant="body2">
                Cierra el periodo <strong>{periodoOrigen.nombre}</strong> desde <em>Periodos y lapsos</em>.
              </Typography>
            )}
            {periodoDestino.estado === "borrador" && (
              <Typography component="li" variant="body2">
                Activa <strong>{periodoDestino.nombre}</strong> cuando estés listo para iniciar el nuevo año escolar.
              </Typography>
            )}
          </Box>
        </Alert>
      )}

      <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", rowGap: 1 }}>
        {periodoDestino && (
          <Button
            component={RouterLink}
            to={`/gedure/academico/secciones?periodo=${periodoDestino.id}`}
            variant="contained"
            size="small"
          >
            Ver secciones de {periodoDestino.nombre}
          </Button>
        )}
        <Button component={RouterLink} to="/gedure/academico" variant="outlined" size="small">
          Volver a periodos
        </Button>
        {failed.length > 0 && (
          <Button variant="text" size="small" onClick={onReset}>
            Revisar pendientes
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
