import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutoModeOutlinedIcon from "@mui/icons-material/AutoModeOutlined";
import FolderZipOutlinedIcon from "@mui/icons-material/FolderZipOutlined";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";
import UnpublishedOutlinedIcon from "@mui/icons-material/UnpublishedOutlined";

function StatItem({ label, value, color }) {
  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
      }}
    >
      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
        {label}
      </Typography>
      <Typography
        variant="h5"
        sx={{
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          color: color ?? "text.primary",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export default function BoletasResumen({
  resumen,
  loteEnCurso,
  canGenerar,
  canPublicar,
  canZip,
  zipLoading,
  onGenerarLote,
  onPublicarSeccion,
  onDespublicarSeccion,
  onDescargarZip,
}) {
  const { total_estudiantes: total = 0, generadas = 0, publicadas = 0, desactualizadas = 0 } = resumen ?? {};

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" },
          gap: 1.5,
        }}
      >
        <StatItem label="Estudiantes activos" value={total} />
        <StatItem label="Generadas" value={generadas} />
        <StatItem label="Publicadas" value={publicadas} color={publicadas > 0 ? "success.main" : undefined} />
        <StatItem
          label="Desactualizadas"
          value={desactualizadas}
          color={desactualizadas > 0 ? "warning.main" : undefined}
        />
      </Box>

      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
        {canGenerar && (
          <Button
            variant="contained"
            size="small"
            startIcon={<AutoModeOutlinedIcon />}
            disabled={loteEnCurso || total === 0}
            onClick={onGenerarLote}
          >
            Generar / actualizar lote
          </Button>
        )}

        {canPublicar && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<PublishOutlinedIcon />}
            disabled={generadas === 0 || publicadas >= generadas}
            onClick={onPublicarSeccion}
          >
            Publicar sección
          </Button>
        )}

        {canZip && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<FolderZipOutlinedIcon />}
            disabled={generadas === 0}
            loading={zipLoading}
            onClick={onDescargarZip}
          >
            Descargar ZIP
          </Button>
        )}

        {canPublicar && publicadas > 0 && (
          <Button
            variant="text"
            color="warning"
            size="small"
            startIcon={<UnpublishedOutlinedIcon />}
            onClick={onDespublicarSeccion}
          >
            Despublicar sección
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
