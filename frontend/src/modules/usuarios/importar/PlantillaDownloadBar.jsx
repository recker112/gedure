/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import { downloadBlob } from "../../../components/utils/downloadBlob";

/**
 * Module
 */
import { useDescargarPlantillaImportacionMutation } from "../usuariosApi";
import { TIPO_BY_VALUE } from "./importarMeta";

/**
 * Descarga las plantillas Excel (.xlsx) y CSV (.csv) del tipo seleccionado y
 * muestra las columnas obligatorias requeridas por ese tipo.
 */
export default function PlantillaDownloadBar({ tipo }) {
  const [descargar] = useDescargarPlantillaImportacionMutation();
  const [downloadingFormat, setDownloadingFormat] = useState(null);

  const meta = TIPO_BY_VALUE[tipo] ?? TIPO_BY_VALUE.representantes_estudiantes;

  const handleDownload = async (formato) => {
    setDownloadingFormat(formato);
    try {
      const blob = await descargar({ tipo, formato }).unwrap();
      if (downloadBlob(blob, `plantilla_${tipo}.${formato}`)) {
        notify.success(`Plantilla ${formato.toUpperCase()} descargada`);
      }
    } catch {
      // `descargarPlantillaImportacion` ya notificó el error vía `handleQueryError`.
    } finally {
      setDownloadingFormat(null);
    }
  };

  return (
    <Box
      sx={{
        p: 2,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.paper",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
      >
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            Plantilla de {meta.label.toLowerCase()}
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
            {meta.description}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap", rowGap: 1 }}>
          <Button
            type="button"
            variant="outlined"
            size="small"
            startIcon={<FileDownloadOutlinedIcon />}
            loading={downloadingFormat === "xlsx"}
            disabled={downloadingFormat !== null && downloadingFormat !== "xlsx"}
            onClick={() => handleDownload("xlsx")}
          >
            Plantilla Excel
          </Button>
          <Button
            type="button"
            variant="outlined"
            size="small"
            startIcon={<FileDownloadOutlinedIcon />}
            loading={downloadingFormat === "csv"}
            disabled={downloadingFormat !== null && downloadingFormat !== "csv"}
            onClick={() => handleDownload("csv")}
          >
            Plantilla CSV
          </Button>
        </Stack>
      </Stack>

      <Box sx={{ mt: 1.5 }}>
        <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.75 }}>
          Columnas obligatorias:
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
          {meta.obligatorias.map((col) => (
            <Chip
              key={col}
              label={col}
              size="small"
              variant="outlined"
              sx={{ fontFamily: "monospace", fontSize: 11.5 }}
            />
          ))}
        </Stack>
      </Box>
    </Box>
  );
}
