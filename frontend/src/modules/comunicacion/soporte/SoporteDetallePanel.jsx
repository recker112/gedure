import { useDispatch } from "react-redux";
import { Controller, useForm } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { notify } from "../../../components/notify/notify";
import { formatDateTime } from "../../../components/utils/dates";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { handleQueryError } from "../../../store/services/ReduxDefault";
import { useUpdateSoporteReporteMutation } from "../api/comunicacionApi";
import { CATEGORIA_SOPORTE_META, ESTADO_SOPORTE_META, ORIGEN_SOPORTE_META } from "../comunicacionLabels";

const TITLE_ID = "soporte-detalle-titulo";

function SoporteForm({ reporte, onClose }) {
  const dispatch = useDispatch();
  const can = useCanAccess();
  const canUpdate = can({ permission: "comunicacion.soporte.update" });
  const [updateReporte, { isLoading }] = useUpdateSoporteReporteMutation();

  const { control, handleSubmit, setError } = useForm({
    defaultValues: {
      estado: reporte.estado ?? "abierto",
      respuesta: reporte.respuesta ?? "",
      enviar_correo: reporte.origen === "contacto_web" && Boolean(reporte.email_contacto),
    },
  });

  const oMeta = ORIGEN_SOPORTE_META[reporte.origen] ?? { label: reporte.origen, color: "default" };
  const cMeta = CATEGORIA_SOPORTE_META[reporte.categoria] ?? { label: reporte.categoria, color: "default" };

  const onSubmit = async (values) => {
    try {
      await updateReporte({
        id: reporte.id,
        estado: values.estado,
        respuesta: values.respuesta.trim() || null,
        ...(reporte.origen === "contacto_web" ? { enviar_correo: Boolean(values.enviar_correo) } : {}),
      }).unwrap();
      notify.success("Reporte actualizado.");
      onClose();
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
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.5 }}>
              <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: "0.08em", lineHeight: 1.4 }}>
                {reporte.codigo}
              </Typography>
              <Chip size="small" label={oMeta.label} color={oMeta.color} variant="outlined" />
              <Chip size="small" label={cMeta.label} color={cMeta.color} />
            </Stack>
            <Typography id={TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25, overflowWrap: "anywhere" }}>
              {reporte.asunto}
            </Typography>
            <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.25 }}>
              Recibido el {formatDateTime(reporte.created_at)}
            </Typography>
          </Box>
          <IconButton size="small" aria-label="Cerrar panel" onClick={onClose} disabled={isLoading}>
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
        <Box sx={{ p: 1.75, borderRadius: 1, bgcolor: "background.paper", border: 1, borderColor: "divider" }}>
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
            Remitente
          </Typography>
          {reporte.origen === "panel" ? (
            <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
              <strong>{reporte.user?.name ?? "Usuario eliminado"}</strong> ({reporte.user?.username ?? "—"})
              {reporte.user?.email ? ` · ${reporte.user.email}` : ""}
            </Typography>
          ) : (
            <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
              <strong>{reporte.nombre_contacto}</strong> · {reporte.email_contacto}
              {reporte.telefono_contacto ? ` · ${reporte.telefono_contacto}` : ""}
            </Typography>
          )}
        </Box>

        <Box>
          <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 0.5 }}>
            Mensaje
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere", lineHeight: 1.7 }}>
            {reporte.mensaje}
          </Typography>
        </Box>

        {(reporte.ruta_origen || reporte.user_agent) && (
          <Alert severity="info" sx={{ py: 0.75 }}>
            {reporte.ruta_origen && (
              <Typography variant="caption" component="p" sx={{ overflowWrap: "anywhere" }}>
                <strong>Ruta:</strong> {reporte.ruta_origen}
              </Typography>
            )}
            {reporte.user_agent && (
              <Typography variant="caption" component="p" sx={{ overflowWrap: "anywhere" }}>
                <strong>Navegador:</strong> {reporte.user_agent}
              </Typography>
            )}
          </Alert>
        )}

        <Divider />

        <Controller
          name="estado"
          control={control}
          render={({ field }) => (
            <TextField {...field} select label="Estado" size="small" fullWidth disabled={!canUpdate}>
              {Object.entries(ESTADO_SOPORTE_META).map(([value, m]) => (
                <MenuItem key={value} value={value}>{m.label}</MenuItem>
              ))}
            </TextField>
          )}
        />

        <Controller
          name="respuesta"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Respuesta"
              multiline
              minRows={4}
              fullWidth
              disabled={!canUpdate}
              helperText={
                reporte.origen === "panel"
                  ? "El usuario recibirá una notificación en su campana y verá esta respuesta en /gedure/ayuda."
                  : "Puedes enviar esta respuesta al correo de contacto activando la opción de abajo."
              }
            />
          )}
        />

        {reporte.origen === "contacto_web" && reporte.email_contacto && canUpdate && (
          <Controller
            name="enviar_correo"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                label="Enviar respuesta por correo electrónico"
              />
            )}
          />
        )}

        {reporte.atendido_por && (
          <Typography variant="caption" color="textSecondary">
            Última respuesta por {reporte.atendido_por.name} el {formatDateTime(reporte.respondido_at)}.
          </Typography>
        )}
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
        <Button type="button" color="inherit" onClick={onClose} disabled={isLoading}>
          Cerrar
        </Button>
        {canUpdate && (
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? "Guardando..." : "Guardar cambios"}
          </Button>
        )}
      </Stack>
    </Box>
  );
}

export default function SoporteDetallePanel({ open, reporte, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={540}>
      {reporte ? <SoporteForm key={`${reporte.id}-${reporte.updated_at}`} reporte={reporte} onClose={onClose} /> : null}
    </ResponsivePanel>
  );
}
