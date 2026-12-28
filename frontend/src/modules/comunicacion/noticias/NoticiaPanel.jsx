import { useState } from "react";
import { useDispatch } from "react-redux";
import { Controller, useForm, useWatch } from "react-hook-form";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import MarkdownView from "../../../components/ui/MarkdownView";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { notify } from "../../../components/notify/notify";
import { NEWS_CATEGORIES } from "../../../core/news/newsCategories";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useCreateNoticiaMutation, useUpdateNoticiaMutation } from "../api/comunicacionApi";
import NoticiaMediaSection from "./NoticiaMediaSection";

const TITLE_ID = "noticia-panel-titulo";

function NoticiaForm({ noticia, onClose, onCreated }) {
  const dispatch = useDispatch();
  const [bodyTab, setBodyTab] = useState("edit");
  const [createNoticia, { isLoading: creating }] = useCreateNoticiaMutation();
  const [updateNoticia, { isLoading: updating }] = useUpdateNoticiaMutation();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: {
      titulo: noticia?.titulo ?? "",
      slug: noticia?.slug ?? "",
      categoria: noticia?.categoria ?? "institucional",
      visibilidad: noticia?.visibilidad ?? "publica",
      extracto: noticia?.extracto ?? "",
      contenido: noticia?.contenido ?? "",
      destacada: Boolean(noticia?.destacada),
    },
  });

  const contenido = useWatch({ control, name: "contenido" }) ?? "";
  const isPublished = noticia?.estado === "publicada";
  const saving = creating || updating;

  const onSubmit = async (values) => {
    const payload = {
      titulo: values.titulo.trim(),
      categoria: values.categoria,
      visibilidad: values.visibilidad,
      extracto: values.extracto.trim(),
      contenido: values.contenido,
      destacada: Boolean(values.destacada),
      ...(!isPublished && values.slug.trim() ? { slug: values.slug.trim() } : {}),
    };

    try {
      if (noticia?.id) {
        await updateNoticia({ id: noticia.id, ...payload }).unwrap();
        notify.success("Noticia actualizada.");
        onClose();
      } else {
        const res = await createNoticia(payload).unwrap();
        notify.success("Noticia creada en borrador. Ya puedes añadir portada y galería.");
        onCreated(res?.data ?? null);
      }
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
    }
  };

  return (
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
              {noticia?.id ? "Editar noticia" : "Nueva noticia"}
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              Las noticias públicas se muestran en la web institucional y en la cartelera; las privadas solo en el panel.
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
        <Controller
          name="titulo"
          control={control}
          rules={{ required: "Ingresa un título.", maxLength: { value: 180, message: "Máximo 180 caracteres." } }}
          render={({ field }) => (
            <TextField {...field} label="Título" required fullWidth size="small" error={Boolean(errors.titulo)} helperText={errors.titulo?.message} />
          )}
        />

        <Controller
          name="slug"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Enlace (slug)"
              fullWidth
              size="small"
              disabled={isPublished}
              error={Boolean(errors.slug)}
              helperText={
                errors.slug?.message ??
                (isPublished ? "El slug no cambia una vez publicada la noticia." : "Opcional; se genera automáticamente si se deja vacío.")
              }
            />
          )}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Controller
            name="categoria"
            control={control}
            render={({ field }) => (
              <TextField {...field} select label="Categoría" size="small" fullWidth>
                {NEWS_CATEGORIES.map((cat) => (
                  <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="visibilidad"
            control={control}
            render={({ field }) => (
              <TextField {...field} select label="Visibilidad" size="small" fullWidth>
                <MenuItem value="publica">Pública (web + panel)</MenuItem>
                <MenuItem value="privada">Privada (solo panel)</MenuItem>
              </TextField>
            )}
          />
        </Stack>

        <Controller
          name="extracto"
          control={control}
          rules={{ required: "Ingresa un resumen breve.", maxLength: { value: 320, message: "Máximo 320 caracteres." } }}
          render={({ field }) => (
            <TextField
              {...field}
              label="Extracto"
              required
              fullWidth
              multiline
              minRows={2}
              size="small"
              error={Boolean(errors.extracto)}
              helperText={errors.extracto?.message ?? `${field.value.length}/320`}
            />
          )}
        />

        <Box>
          <Tabs value={bodyTab} onChange={(_e, val) => setBodyTab(val)} sx={{ mb: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <Tab value="edit" label="Editar" />
            <Tab value="preview" label="Vista previa" />
          </Tabs>

          {bodyTab === "edit" ? (
            <Controller
              name="contenido"
              control={control}
              rules={{ required: "Escribe el contenido de la noticia." }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Contenido (Markdown básico)"
                  required
                  fullWidth
                  multiline
                  minRows={7}
                  error={Boolean(errors.contenido)}
                  helperText={errors.contenido?.message}
                />
              )}
            />
          ) : (
            <Box sx={{ p: 2, minHeight: 160, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
              {contenido.trim() ? <MarkdownView content={contenido} /> : <Typography variant="body2" color="textSecondary">Sin contenido.</Typography>}
            </Box>
          )}
        </Box>

        <Controller
          name="destacada"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
              label="Marcar como destacada"
            />
          )}
        />

        {noticia?.id && <NoticiaMediaSection noticiaId={noticia.id} />}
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
          {saving ? "Guardando..." : noticia?.id ? "Guardar cambios" : "Crear borrador"}
        </Button>
      </Stack>
    </Box>
  );
}

export default function NoticiaPanel({ open, noticia, formKey, onClose, onCreated }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={600}>
      <NoticiaForm key={formKey} noticia={noticia} onClose={onClose} onCreated={onCreated} />
    </ResponsivePanel>
  );
}
