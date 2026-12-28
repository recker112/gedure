/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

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

  const methods = useForm({
    defaultValues: {
      tipo: TIPO_IMPORTACION_OPTIONS[0].value,
      archivo: null,
    },
  });

  const tipo = useWatch({ control: methods.control, name: "tipo" });
  const archivo = useWatch({ control: methods.control, name: "archivo" });

  const [subirImportacion, { isLoading: isUploading }] = useSubirImportacionMutation();

  const onValid = async (values) => {
    if (!values.archivo) {
      methods.setError("archivo", {
        message: "Selecciona un archivo Excel (.xlsx) o CSV (.csv) antes de continuar.",
      });
      return;
    }

    methods.clearErrors("archivo");
    try {
      const created = await subirImportacion({
        tipo: values.tipo,
        archivo: values.archivo,
        setError: methods.setError,
      }).unwrap();
      if (created?.id) {
        navigate(moduleUrl("usuarios", { path: `importar/${created.id}` }));
      }
    } catch {
      // `subirImportacion` ya notificó y marcó el error 422 en `archivo` vía `handleQueryError`.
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

      <FormProvider {...methods}>
        <Box
          component="form"
          onSubmit={methods.handleSubmit(onValid)}
          noValidate
          sx={{
            p: { xs: 2, sm: 3 },
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.surface",
          }}
        >
          <Stack spacing={2.5}>
            <Controller
              name="tipo"
              control={methods.control}
              render={({ field }) => (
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
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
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
              )}
            />

            <PlantillaDownloadBar tipo={tipo} />

            <Controller
              name="archivo"
              control={methods.control}
              render={({ field, fieldState }) => (
                <FileDropField
                  value={field.value}
                  onChange={(file) => {
                    field.onChange(file);
                    methods.clearErrors("archivo");
                  }}
                  error={fieldState.error?.message}
                  disabled={isUploading}
                />
              )}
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
      </FormProvider>

      <ImportacionesHistorial />
    </Box>
  );
}
