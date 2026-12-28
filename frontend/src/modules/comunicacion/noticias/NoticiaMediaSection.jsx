import { useState } from "react";
import { useDispatch } from "react-redux";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

import AuthImage from "../../../components/ui/AuthImage";
import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import {
  useAgregarImagenNoticiaMutation,
  useEliminarImagenNoticiaMutation,
  useEliminarPortadaNoticiaMutation,
  useGetAdminNoticiaQuery,
  useReordenarImagenesNoticiaMutation,
  useSubirPortadaNoticiaMutation,
} from "../api/comunicacionApi";

const MAX_GALERIA = 8;

export default function NoticiaMediaSection({ noticiaId, disabled = false }) {
  const dispatch = useDispatch();
  const [pieNuevo, setPieNuevo] = useState("");
  const { data } = useGetAdminNoticiaQuery(noticiaId, { skip: !noticiaId });
  const noticia = data?.data;
  const imagenes = noticia?.imagenes ?? [];

  const [subirPortada, { isLoading: uploadingCover }] = useSubirPortadaNoticiaMutation();
  const [eliminarPortada, { isLoading: deletingCover }] = useEliminarPortadaNoticiaMutation();
  const [agregarImagen, { isLoading: uploadingPhoto }] = useAgregarImagenNoticiaMutation();
  const [reordenarImagenes, { isLoading: reordering }] = useReordenarImagenesNoticiaMutation();
  const [eliminarImagen, { isLoading: deletingPhoto }] = useEliminarImagenNoticiaMutation();

  const onPortadaChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await subirPortada({ id: noticiaId, file }).unwrap();
      notify.success("Portada actualizada.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const onEliminarPortada = async () => {
    try {
      await eliminarPortada(noticiaId).unwrap();
      notify.success("Portada eliminada.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const onAgregarFoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await agregarImagen({ id: noticiaId, file, pie: pieNuevo.trim() || undefined }).unwrap();
      setPieNuevo("");
      notify.success("Imagen añadida a la galería.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const mover = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= imagenes.length) return;
    const copy = [...imagenes];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    try {
      await reordenarImagenes({
        id: noticiaId,
        imagenes: copy.map((img, i) => ({ id: img.id, orden: i, pie: img.pie ?? null })),
      }).unwrap();
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const onEliminarFoto = async (imagenId) => {
    try {
      await eliminarImagen({ id: noticiaId, imagenId }).unwrap();
      notify.success("Imagen eliminada.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  if (!noticia) return null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Divider />
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        Portada
      </Typography>
      {noticia.tiene_portada && noticia.portada_url && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
          <AuthImage src={noticia.portada_url} alt={noticia.titulo} fallbackHeight={160} sx={{ width: "100%", height: 160, objectFit: "cover", display: "block" }} />
        </Box>
      )}
      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button
          component="label"
          size="small"
          variant="outlined"
          startIcon={<UploadFileOutlinedIcon />}
          disabled={disabled || uploadingCover}
        >
          {uploadingCover ? "Subiendo..." : noticia.tiene_portada ? "Cambiar portada" : "Subir portada"}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPortadaChange} />
        </Button>
        {noticia.tiene_portada && (
          <Button size="small" color="error" disabled={disabled || deletingCover} onClick={onEliminarPortada}>
            Quitar portada
          </Button>
        )}
      </Stack>

      <Divider />
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        Galería ({imagenes.length} / {MAX_GALERIA})
      </Typography>

      {imagenes.length < MAX_GALERIA && (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
          <TextField
            size="small"
            label="Pie de foto (opcional)"
            value={pieNuevo}
            onChange={(e) => setPieNuevo(e.target.value)}
            sx={{ flex: 1 }}
            disabled={disabled || uploadingPhoto}
          />
          <Button
            component="label"
            size="small"
            variant="outlined"
            startIcon={<UploadFileOutlinedIcon />}
            disabled={disabled || uploadingPhoto}
          >
            {uploadingPhoto ? "Subiendo..." : "Añadir foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onAgregarFoto} />
          </Button>
        </Stack>
      )}

      {imagenes.length > 0 && (
        <Stack spacing={1}>
          {imagenes.map((img, index) => (
            <Stack
              key={img.id}
              direction="row"
              spacing={1.25}
              sx={{ alignItems: "center", p: 1, border: 1, borderColor: "divider", borderRadius: 1 }}
            >
              <AuthImage src={img.url} alt={img.pie || `Foto ${index + 1}`} fallbackHeight={52} sx={{ width: 64, height: 52, objectFit: "cover", borderRadius: 0.75, flexShrink: 0 }} />
              <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }} color={img.pie ? "textPrimary" : "textSecondary"}>
                {img.pie || `Imagen ${index + 1}`}
              </Typography>
              <IconButton size="small" aria-label="Subir orden" disabled={disabled || reordering || index === 0} onClick={() => mover(index, -1)}>
                <ArrowUpwardIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label="Bajar orden" disabled={disabled || reordering || index === imagenes.length - 1} onClick={() => mover(index, 1)}>
                <ArrowDownwardIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" color="error" aria-label="Eliminar foto" disabled={disabled || deletingPhoto} onClick={() => onEliminarFoto(img.id)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  );
}
