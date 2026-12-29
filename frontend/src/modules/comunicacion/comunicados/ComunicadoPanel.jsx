import { useState } from "react";
import { useDispatch } from "react-redux";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import { InputHook } from "../../../components/form/inputs/InputHook";
import MarkdownEditor from "../../../components/ui/MarkdownEditor";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { notify } from "../../../components/notify/notify";
import { AUDIENCIA_LABELS } from "../comunicacionLabels";
import {
  useCreateComunicadoMutation,
  usePreviewAudienciaComunicadoMutation,
  useUpdateComunicadoMutation,
} from "../api/comunicacionApi";
import ComunicadoAudienciaSection from "./ComunicadoAudienciaSection";

const TITLE_ID = "comunicado-panel-titulo";

function buildDefaultValues(comunicado) {
  const cfg = comunicado?.audiencia_config ?? {};
  return {
    titulo: comunicado?.titulo ?? "",
    prioridad: comunicado?.prioridad ?? "normal",
    audiencia_tipo: comunicado?.audiencia_tipo ?? "todos",
    roles: Array.isArray(cfg.roles) ? cfg.roles : [],
    plan_id: cfg.plan_id ? String(cfg.plan_id) : "",
    grado_id: cfg.grado_id ? String(cfg.grado_id) : "",
    seccion_ids: Array.isArray(cfg.seccion_ids) ? cfg.seccion_ids.map(String) : [],
    cuerpo: comunicado?.cuerpo ?? "",
    enviar_correo: Boolean(comunicado?.enviar_correo),
  };
}

function buildAudienciaPayload(values) {
  const tipo = values.audiencia_tipo;
  if (tipo === "roles") return { audiencia_tipo: tipo, audiencia_config: { roles: values.roles } };
  if (tipo === "plan") return { audiencia_tipo: tipo, audiencia_config: { plan_id: Number(values.plan_id) } };
  if (tipo === "grado") return { audiencia_tipo: tipo, audiencia_config: { grado_id: Number(values.grado_id) } };
  if (tipo === "seccion") {
    return { audiencia_tipo: tipo, audiencia_config: { seccion_ids: values.seccion_ids.map(Number) } };
  }
  return { audiencia_tipo: "todos", audiencia_config: null };
}

function ComunicadoForm({ comunicado, onClose }) {
  const dispatch = useDispatch();
  const [preview, setPreview] = useState(null);

  const [createComunicado, { isLoading: creating }] = useCreateComunicadoMutation();
  const [updateComunicado, { isLoading: updating }] = useUpdateComunicadoMutation();
  const [previewAudiencia, { isLoading: previewing }] = usePreviewAudienciaComunicadoMutation();

  const methods = useForm({ defaultValues: buildDefaultValues(comunicado) });
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const audienciaTipo = useWatch({ control, name: "audiencia_tipo" });
  const watchedValues = useWatch({ control });

  const handlePreview = async () => {
    try {
      const payload = buildAudienciaPayload(watchedValues);
      const res = await previewAudiencia(payload).unwrap();
      setPreview(res?.data ?? null);
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
    }
  };

  const onSubmit = async (values) => {
    const payload = {
      titulo: values.titulo.trim(),
      cuerpo: values.cuerpo,
      prioridad: values.prioridad,
      enviar_correo: Boolean(values.enviar_correo),
      ...buildAudienciaPayload(values),
    };

    try {
      if (comunicado?.id) {
        await updateComunicado({ id: comunicado.id, ...payload }).unwrap();
        notify.success("Comunicado actualizado.");
      } else {
        await createComunicado(payload).unwrap();
        notify.success("Comunicado creado en borrador.");
      }
      onClose();
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
    }
  };

  const saving = creating || updating;

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
      <Box
        sx={{
          px: 3,
          pt: 2.5,
          pb: 2,
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id={TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25 }}>
              {comunicado?.id ? "Editar borrador" : "Nuevo comunicado"}
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              Redacta el aviso, calcula los destinatarios y publícalo cuando esté listo.
            </Typography>
          </Box>
          <IconButton size="small" aria-label="Cerrar panel" onClick={onClose} disabled={saving}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          overflowY: "auto",
          scrollbarGutter: "stable",
          p: 3,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <InputHook
          name="titulo"
          label="Título"
          fullWidth
          size="small"
          rules={{ required: "Ingresa un título.", maxLength: { value: 180, message: "Máximo 180 caracteres." } }}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <InputHook name="prioridad" select label="Prioridad" size="small" fullWidth>
            <MenuItem value="normal">Normal</MenuItem>
            <MenuItem value="importante">Importante</MenuItem>
            <MenuItem value="urgente">Urgente</MenuItem>
          </InputHook>

          <InputHook
            name="audiencia_tipo"
            select
            label="Audiencia"
            size="small"
            fullWidth
            onChange={() => setPreview(null)}
          >
            {Object.entries(AUDIENCIA_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </InputHook>
        </Stack>

        <ComunicadoAudienciaSection
          audienciaTipo={audienciaTipo}
          preview={preview}
          previewing={previewing}
          onPreview={handlePreview}
          onPreviewChange={setPreview}
        />

        <Controller
          name="cuerpo"
          control={control}
          rules={{ required: "Escribe el contenido del comunicado." }}
          render={({ field }) => (
            <MarkdownEditor
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              label="Contenido"
              required
              disabled={saving}
              error={Boolean(errors.cuerpo)}
              helperText={errors.cuerpo?.message}
            />
          )}
        />

        <Controller
          name="enviar_correo"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
              label="Enviar también por correo electrónico"
            />
          )}
        />
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          px: 3,
          py: 1.75,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          justifyContent: "flex-end",
          flexShrink: 0,
        }}
      >
        <Button type="button" color="inherit" onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={saving}>
          {saving ? "Guardando..." : "Guardar borrador"}
        </Button>
      </Stack>
      </Box>
    </FormProvider>
  );
}

export default function ComunicadoPanel({ open, comunicado, formKey, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={560}>
      <ComunicadoForm key={formKey} comunicado={comunicado} onClose={onClose} />
    </ResponsivePanel>
  );
}
