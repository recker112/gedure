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
import { notify } from "../../../components/notify/notify";
import { NEWS_CATEGORIES } from "../../../core/news/newsCategories";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useCreateNoticiaMutation, useUpdateNoticiaMutation } from "../api/comunicacionApi";
import NoticiaMediaSection from "./NoticiaMediaSection";

const TITLE_ID = "noticia-panel-titulo";

function NoticiaForm({ noticia, onClose, onCreated }) {
  const dispatch = useDispatch();
  const [createNoticia, { isLoading: creating }] = useCreateNoticiaMutation();
  const [updateNoticia, { isLoading: updating }] = useUpdateNoticiaMutation();

  const methods = useForm({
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
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const extracto = useWatch({ control, name: "extracto" }) ?? "";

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
        <InputHook
          name="titulo"
          label="Título"
          fullWidth
          size="small"
          rules={{ required: "Ingresa un título.", maxLength: { value: 180, message: "Máximo 180 caracteres." } }}
        />

        <InputHook
          name="slug"
          label="Enlace (slug)"
          fullWidth
          size="small"
          disabled={isPublished}
          helperText={
            isPublished
              ? "El slug no cambia una vez publicada la noticia."
              : "Opcional; se genera automáticamente si se deja vacío."
          }
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <InputHook name="categoria" select label="Categoría" size="small" fullWidth>
            {NEWS_CATEGORIES.map((cat) => (
              <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>
            ))}
          </InputHook>
          <InputHook name="visibilidad" select label="Visibilidad" size="small" fullWidth>
            <MenuItem value="publica">Pública (web + panel)</MenuItem>
            <MenuItem value="privada">Privada (solo panel)</MenuItem>
          </InputHook>
        </Stack>

        <InputHook
          name="extracto"
          label="Extracto"
          fullWidth
          multiline
          minRows={2}
          size="small"
          helperText={`${extracto.length}/320`}
          rules={{ required: "Ingresa un resumen breve.", maxLength: { value: 320, message: "Máximo 320 caracteres." } }}
        />

        <Controller
          name="contenido"
          control={control}
          rules={{ required: "Escribe el contenido de la noticia." }}
          render={({ field }) => (
            <MarkdownEditor
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              label="Contenido"
              required
              disabled={saving}
              error={Boolean(errors.contenido)}
              helperText={errors.contenido?.message}
              imageHint="Para añadir fotos usa la sección Portada y galería al final de este panel (disponible tras crear el borrador)."
            />
          )}
        />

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
    </FormProvider>
  );
}

export default function NoticiaPanel({ open, noticia, formKey, onClose, onCreated }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={600}>
      <NoticiaForm key={formKey} noticia={noticia} onClose={onClose} onCreated={onCreated} />
    </ResponsivePanel>
  );
}
