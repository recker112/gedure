/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

function MetricCard({ label, value, caption, color = "text.primary" }) {
  return (
    <Box
      sx={{
        p: 2,
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.paper",
      }}
    >
      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
        {label}
      </Typography>
      <Typography variant="h5" component="p" sx={{ mt: 0.5, fontWeight: 700, color }}>
        {value}
      </Typography>
      {caption && (
        <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
          {caption}
        </Typography>
      )}
    </Box>
  );
}

function buildMetrics(tipo, estado, resumen) {
  const esRepEst = tipo === "representantes_estudiantes";

  if (estado === "completada") {
    const metrics = [
      {
        label: "Filas aplicadas",
        value: resumen.aplicadas ?? 0,
        color: "success.main",
        caption: typeof resumen.filas === "number" ? `de ${resumen.filas} leídas` : undefined,
      },
      {
        label: "Filas fallidas",
        value: resumen.fallidas ?? 0,
        color: (resumen.fallidas ?? 0) > 0 ? "error.main" : "text.primary",
        caption: (resumen.con_error ?? 0) > 0 ? `${resumen.con_error} con error previo` : undefined,
      },
      {
        label: "Cuentas creadas",
        value: resumen.usuarios_creados ?? 0,
        color: "primary.main",
        caption: `${resumen.usuarios_actualizados ?? 0} actualizadas`,
      },
    ];

    if (esRepEst) {
      metrics.push(
        {
          label: "Estudiantes creados",
          value: resumen.estudiantes_creados ?? 0,
          color: "primary.main",
          caption: `${resumen.estudiantes_actualizados ?? 0} actualizados`,
        },
        {
          label: "Vínculos creados",
          value: resumen.vinculos_creados ?? 0,
        },
      );
    }

    return metrics;
  }

  const metrics = [
    {
      label: "Filas leídas",
      value: resumen.filas ?? 0,
    },
    {
      label: "Filas válidas",
      value: resumen.validas ?? 0,
      color: "success.main",
    },
    {
      label: "Filas con error",
      value: resumen.con_error ?? 0,
      color: (resumen.con_error ?? 0) > 0 ? "error.main" : "text.primary",
    },
    {
      label: "Cuentas nuevas",
      value: resumen.usuarios_nuevos ?? 0,
      color: "primary.main",
      caption: `${resumen.usuarios_existentes ?? 0} existentes`,
    },
  ];

  if (esRepEst) {
    metrics.push(
      {
        label: "Estudiantes nuevos",
        value: resumen.estudiantes_nuevos ?? 0,
        color: "primary.main",
        caption: `${resumen.estudiantes_existentes ?? 0} existentes`,
      },
      {
        label: "Vínculos nuevos",
        value: resumen.vinculos_nuevos ?? 0,
      },
    );
  }

  return metrics;
}

/**
 * Tarjetas de contadores del resumen de validación o resultado final, más
 * aviso si el archivo contenía columnas desconocidas ignoradas.
 */
export default function ImportacionResumen({ tipo, estado, resumen }) {
  if (!resumen) return null;

  const metrics = buildMetrics(tipo, estado, resumen);
  const avisos = Array.isArray(resumen.avisos) ? resumen.avisos.filter(Boolean) : [];

  return (
    <Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(3, minmax(0, 1fr))",
            md: `repeat(${Math.min(metrics.length, 4)}, minmax(0, 1fr))`,
          },
          gap: 1.5,
        }}
      >
        {metrics.map((metric) => (
          <MetricCard
            key={metric.label}
            label={metric.label}
            value={metric.value}
            caption={metric.caption}
            color={metric.color}
          />
        ))}
      </Box>

      {avisos.length > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Se ignoraron columnas no reconocidas en el archivo: {avisos.join(", ")}.
        </Alert>
      )}
    </Box>
  );
}
