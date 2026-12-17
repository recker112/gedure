/**
 * React
 */
import { useState } from "react";

/**
 * React Router
 */
import { useNavigate } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import { moduleUrl } from "../../../apps/moduleUrl";
import FileDropField from "../../../components/form/FileDropField";
import SectionLabel from "../../../components/ui/SectionLabel";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useSubirImportacionMutation } from "../usuariosApi";
import { TIPO_IMPORTACION_OPTIONS } from "./importarMeta";
import ImportacionesHistorial from "./ImportacionesHistorial";
import PlantillaDownloadBar from "./PlantillaDownloadBar";

/**
 * Pantalla principal del asistente de importación (`/gedure/usuarios/importar`):
 * selección de tipo, descarga de plantillas, subida de archivo y acceso al
 * historial de importaciones recientes.
 */
export default function ImportarPage() {
  useTitleHook("Importar");
  const navigate = useNavigate();

  const [tipo, setTipo] = useState(TIPO_IMPORTACION_OPTIONS[0].value);
  const [archivo, setArchivo] = useState(null);
  const [fileError, setFileError] = useState(null);

  const [subirImportacion, { isLoading: isUploading }] = useSubirImportacionMutation();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!archivo) {
      setFileError("Selecciona un archivo Excel (.xlsx) o CSV (.csv) antes de continuar.");
      return;
    }

    setFileError(null);
    try {
      const created = await subirImportacion({ tipo, archivo }).unwrap();
      if (created?.id) {
        navigate(moduleUrl("usuarios", { path: `importar/${created.id}` }));
      }
    } catch (err) {
      const fieldMsg = err?.data?.errors?.archivo?.[0];
      if (fieldMsg) setFileError(fieldMsg);
    }
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Usuarios</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Importación masiva
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Descarga la plantilla oficial, sube tu archivo Excel o CSV y revisa el resultado antes de confirmar.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          p: { xs: 2, sm: 3 },
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Stack spacing={2.5}>
          <FormControl component="fieldset" disabled={isUploading}>
            <FormLabel
              component="legend"
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: "text.primary",
                mb: 0.5,
                "&.Mui-focused": { color: "text.primary" },
              }}
            >
              Tipo de importación
            </FormLabel>
            <RadioGroup
              row
              name="tipo-importacion"
              value={tipo}
              onChange={(event) => setTipo(event.target.value)}
            >
              {TIPO_IMPORTACION_OPTIONS.map((option) => (
                <FormControlLabel
                  key={option.value}
                  value={option.value}
                  control={<Radio size="small" />}
                  label={option.label}
                />
              ))}
            </RadioGroup>
          </FormControl>

          <PlantillaDownloadBar tipo={tipo} />

          <FileDropField
            value={archivo}
            onChange={(file) => {
              setArchivo(file);
              setFileError(null);
            }}
            error={fileError}
            disabled={isUploading}
          />

          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button
              type="submit"
              variant="contained"
              startIcon={<UploadFileOutlinedIcon />}
              loading={isUploading}
              disabled={!archivo || isUploading}
            >
              Subir y validar
            </Button>
          </Stack>
        </Stack>
      </Box>

      <ImportacionesHistorial />
    </Box>
  );
}
