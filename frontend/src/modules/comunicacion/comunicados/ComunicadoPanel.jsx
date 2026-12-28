import { useState } from "react";
import { useDispatch } from "react-redux";
import { Controller, useForm, useWatch } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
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
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";

import MarkdownView from "../../../components/ui/MarkdownView";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { useGetPlanesQuery, useGetSeccionesQuery } from "../../academico/academicoApi";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { notify } from "../../../components/notify/notify";
import { AUDIENCIA_LABELS, ROLE_OPTIONS } from "../comunicacionLabels";
import {
  useCreateComunicadoMutation,
  usePreviewAudienciaComunicadoMutation,
  useUpdateComunicadoMutation,
} from "../api/comunicacionApi";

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
  const can = useCanAccess();
  const [bodyTab, setBodyTab] = useState("edit");
  const [preview, setPreview] = useState(null);

  const [createComunicado, { isLoading: creating }] = useCreateComunicadoMutation();
  const [updateComunicado, { isLoading: updating }] = useUpdateComunicadoMutation();
  const [previewAudiencia, { isLoading: previewing }] = usePreviewAudienciaComunicadoMutation();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: buildDefaultValues(comunicado) });

  const audienciaTipo = useWatch({ control, name: "audiencia_tipo" });
  const cuerpo = useWatch({ control, name: "cuerpo" }) ?? "";
  const watchedValues = useWatch({ control });

  const canPlanes = can({ permission: "academico.plan.show" });
  const canSecciones = can({ permission: "academico.seccion.show" });

  const { data: planesData } = useGetPlanesQuery(undefined, {
    skip: !canPlanes || !["plan", "grado"].includes(audienciaTipo),
  });
  const { data: seccionesData } = useGetSeccionesQuery(
    { per_page: 100 },
    { skip: !canSecciones || audienciaTipo !== "seccion" },
  );

  const planes = planesData?.data ?? [];
  const grados = planes.flatMap((plan) =>
    (plan.grados ?? []).map((grado) => ({
      id: grado.id,
      label: `${plan.nombre} · ${grado.nombre}`,
    })),
  );
  const secciones = seccionesData?.data ?? [];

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
        <Controller
          name="titulo"
          control={control}
          rules={{ required: "Ingresa un título.", maxLength: { value: 180, message: "Máximo 180 caracteres." } }}
          render={({ field }) => (
            <TextField
              {...field}
              label="Título"
              required
              fullWidth
              size="small"
              error={Boolean(errors.titulo)}
              helperText={errors.titulo?.message}
            />
          )}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Controller
            name="prioridad"
            control={control}
            render={({ field }) => (
              <TextField {...field} select label="Prioridad" size="small" fullWidth>
                <MenuItem value="normal">Normal</MenuItem>
                <MenuItem value="importante">Importante</MenuItem>
                <MenuItem value="urgente">Urgente</MenuItem>
              </TextField>
            )}
          />

          <Controller
            name="audiencia_tipo"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Audiencia"
                size="small"
                fullWidth
                onChange={(event) => {
                  field.onChange(event);
                  setPreview(null);
                }}
              >
                {Object.entries(AUDIENCIA_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        </Stack>

        {audienciaTipo === "roles" && (
          <Controller
            name="roles"
            control={control}
            rules={{ validate: (v) => (Array.isArray(v) && v.length > 0) || "Selecciona al menos un rol." }}
            render={({ field }) => (
              <Box>
                <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
                  Roles destinatarios
                </Typography>
                <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
                  {ROLE_OPTIONS.map((opt) => {
                    const checked = field.value.includes(opt.value);
                    return (
                      <FormControlLabel
                        key={opt.value}
                        control={
                          <Checkbox
                            size="small"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? field.value.filter((item) => item !== opt.value)
                                : [...field.value, opt.value];
                              field.onChange(next);
                              setPreview(null);
                            }}
                          />
                        }
                        label={opt.label}
                      />
                    );
                  })}
                </Stack>
                {errors.roles && (
                  <Typography variant="caption" color="error">
                    {errors.roles.message}
                  </Typography>
                )}
              </Box>
            )}
          />
        )}

        {audienciaTipo === "plan" && (
          <Controller
            name="plan_id"
            control={control}
            rules={{ required: "Selecciona un plan de estudio." }}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Plan de estudio"
                size="small"
                fullWidth
                error={Boolean(errors.plan_id)}
                helperText={errors.plan_id?.message}
              >
                {planes.map((plan) => (
                  <MenuItem key={plan.id} value={String(plan.id)}>
                    {plan.nombre}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        )}

        {audienciaTipo === "grado" && (
          <Controller
            name="grado_id"
            control={control}
            rules={{ required: "Selecciona un grado." }}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Grado o año"
                size="small"
                fullWidth
                error={Boolean(errors.grado_id)}
                helperText={errors.grado_id?.message}
              >
                {grados.map((grado) => (
                  <MenuItem key={grado.id} value={String(grado.id)}>
                    {grado.label}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        )}

        {audienciaTipo === "seccion" && (
          <Controller
            name="seccion_ids"
            control={control}
            rules={{ validate: (v) => (Array.isArray(v) && v.length > 0) || "Selecciona al menos una sección." }}
            render={({ field }) => (
              <TextField
                select
                label="Secciones"
                size="small"
                fullWidth
                value={field.value}
                onChange={(event) => {
                  const value = event.target.value;
                  field.onChange(typeof value === "string" ? value.split(",") : value);
                  setPreview(null);
                }}
                error={Boolean(errors.seccion_ids)}
                helperText={errors.seccion_ids?.message}
                slotProps={{
                  select: {
                    multiple: true,
                    renderValue: (selected) =>
                      secciones
                        .filter((s) => selected.includes(String(s.id)))
                        .map((s) => `${s.grado?.nombre_corto ?? ""} ${s.letra}`.trim())
                        .join(", "),
                  },
                }}
              >
                {secciones.map((sec) => (
                  <MenuItem key={sec.id} value={String(sec.id)}>
                    {sec.grado?.nombre_corto ?? sec.grado?.nombre} {sec.letra}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        )}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <Button
            type="button"
            variant="outlined"
            size="small"
            startIcon={<GroupOutlinedIcon />}
            disabled={previewing}
            onClick={handlePreview}
          >
            {previewing ? "Calculando..." : "Calcular destinatarios"}
          </Button>
          {preview && (
            <Typography variant="body2" color="textSecondary">
              <strong>{preview.total}</strong> destinatarios activos
            </Typography>
          )}
        </Stack>

        {preview && preview.muestra?.length > 0 && (
          <Alert severity="info" sx={{ py: 0.75 }}>
            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
              {preview.muestra.slice(0, 6).map((u) => (
                <Chip key={u.id} size="small" label={u.name} variant="outlined" />
              ))}
            </Stack>
          </Alert>
        )}

        <Box>
          <Tabs value={bodyTab} onChange={(_e, val) => setBodyTab(val)} sx={{ mb: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <Tab value="edit" label="Editar" />
            <Tab value="preview" label="Vista previa" />
          </Tabs>

          {bodyTab === "edit" ? (
            <Controller
              name="cuerpo"
              control={control}
              rules={{ required: "Escribe el contenido del comunicado." }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Contenido (Markdown básico)"
                  required
                  fullWidth
                  multiline
                  minRows={7}
                  error={Boolean(errors.cuerpo)}
                  helperText={errors.cuerpo?.message ?? "Admite ## encabezados, **negrita**, *cursiva*, listas y enlaces seguros."}
                />
              )}
            />
          ) : (
            <Box sx={{ p: 2, minHeight: 160, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
              {cuerpo.trim() ? (
                <MarkdownView content={cuerpo} />
              ) : (
                <Typography variant="body2" color="textSecondary">
                  Aún no hay contenido para previsualizar.
                </Typography>
              )}
            </Box>
          )}
        </Box>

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
  );
}

export default function ComunicadoPanel({ open, comunicado, formKey, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={560}>
      <ComunicadoForm key={formKey} comunicado={comunicado} onClose={onClose} />
    </ResponsivePanel>
  );
}
