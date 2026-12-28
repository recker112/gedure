/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DataObjectOutlinedIcon from "@mui/icons-material/DataObjectOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Tarjeta editorial plana para cada slot de plantilla `.docx` del MPPE.
 */
export default function PlantillaCard({
  plantilla,
  downloadingActual = false,
  downloadingBase = false,
  onUpload,
  onViewMarkers,
  onDownloadActual,
  onDownloadBase,
  onRestore,
}) {
  const detectadas = plantilla.variables_detectadas ?? [];
  const desconocidas = plantilla.variables_desconocidas ?? [];
  const esPersonalizada = Boolean(plantilla.es_personalizada);

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        p: 2.5,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0 }}>
            <SectionLabel sx={{ mb: 0.25 }}>{plantilla.ambito_label}</SectionLabel>
            <Typography variant="h6" component="h2" sx={{ fontSize: 17, lineHeight: 1.25 }}>
              {plantilla.nombre}
            </Typography>
          </Box>

          <Chip
            size="small"
            label={esPersonalizada ? "Personalizada" : "Plantilla base"}
            color={esPersonalizada ? "primary" : "default"}
            variant={esPersonalizada ? "filled" : "outlined"}
            sx={{ flexShrink: 0 }}
          />
        </Stack>

        {plantilla.descripcion && (
          <Typography variant="body2" color="textSecondary">
            {plantilla.descripcion}
          </Typography>
        )}

        {(esPersonalizada && plantilla.nombre_original) || plantilla.updated_at ? (
          <Stack spacing={0.25}>
            {esPersonalizada && plantilla.nombre_original && (
              <Typography variant="caption" color="textPrimary" sx={{ fontWeight: 500 }} noWrap>
                Archivo: {plantilla.nombre_original}
              </Typography>
            )}
            {plantilla.updated_at && (
              <Typography variant="caption" color="textSecondary">
                Actualizada: {formatDateTime(plantilla.updated_at)}
                {plantilla.actualizada_por?.name ? ` · ${plantilla.actualizada_por.name}` : ""}
              </Typography>
            )}
          </Stack>
        ) : null}

        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 0.75, pt: 0.5 }}>
          <Chip size="small" variant="outlined" label={`${detectadas.length} marcadores detectados`} />
          {desconocidas.length > 0 && (
            <Chip
              size="small"
              color="warning"
              label={`${desconocidas.length} no reconocido${desconocidas.length === 1 ? "" : "s"}`}
            />
          )}
        </Stack>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, mt: 2.5 }}>
        <Button variant="contained" size="small" startIcon={<UploadFileOutlinedIcon />} onClick={onUpload}>
          Subir .docx
        </Button>
        <Button variant="outlined" size="small" startIcon={<DataObjectOutlinedIcon />} onClick={onViewMarkers}>
          Ver marcadores
        </Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<FileDownloadOutlinedIcon />}
          loading={downloadingActual}
          onClick={onDownloadActual}
        >
          {esPersonalizada ? "Descargar actual" : "Descargar plantilla"}
        </Button>
        {esPersonalizada && (
          <>
            <Button variant="text" size="small" loading={downloadingBase} onClick={onDownloadBase}>
              Descargar base
            </Button>
            <Button
              variant="text"
              color="warning"
              size="small"
              startIcon={<RestoreOutlinedIcon />}
              onClick={onRestore}
            >
              Restaurar base
            </Button>
          </>
        )}
      </Stack>
    </Box>
  );
}
