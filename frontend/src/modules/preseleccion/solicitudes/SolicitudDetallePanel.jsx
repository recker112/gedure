/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";

/**
 * Components
 */
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDate, formatDateTime } from "../../../components/utils/dates";
import { useGetConvocatoriaQuery, useGetSolicitudQuery } from "../api/preseleccionApi";
import { ESTADO_SOLICITUD_META } from "../preseleccionLabels";
import SolicitudEditForm from "./SolicitudEditForm";

const TITLE_ID = "solicitud-detalle-titulo";

function InfoBlock({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>
        {value || "—"}
      </Typography>
    </Box>
  );
}

function SolicitudDetalleContent({
  solicitud,
  canRevisar,
  canAceptar,
  onClose,
  onOpenEstado,
  onOpenCitar,
  onOpenRechazar,
  onOpenAceptar,
}) {
  const [editing, setEditing] = useState(false);
  const { data: convData } = useGetConvocatoriaQuery(solicitud.convocatoria_id, {
    skip: !editing || !solicitud.convocatoria_id,
  });

  const meta = ESTADO_SOLICITUD_META[solicitud.estado] ?? {
    label: solicitud.estado_label || solicitud.estado,
    color: "default",
  };
  const coincidencias = solicitud.coincidencias ?? {};
  const cupo = solicitud.cupo_info;
  const repExistente = coincidencias.representante_existente;
  const correoAjeno = coincidencias.correo_en_otra_cuenta;
  const estExistente = coincidencias.estudiante_existente;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{
          px: 3,
          py: 2,
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
            <Typography id={TITLE_ID} variant="h6" component="h2" sx={{ fontWeight: 700 }}>
              {solicitud.codigo}
            </Typography>
            <Chip size="small" label={solicitud.estado_label || meta.label} color={meta.color} />
          </Stack>
          <Typography variant="caption" color="textSecondary">
            {solicitud.convocatoria?.titulo}
            {solicitud.convocatoria?.periodo_escolar?.nombre
              ? ` · ${solicitud.convocatoria.periodo_escolar.nombre}`
              : ""}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Cerrar expediente" size="small">
          <CloseIcon />
        </IconButton>
      </Stack>

      <Box sx={{ flex: 1, overflowY: "auto", p: 3, bgcolor: "background.default" }}>
        <Stack spacing={2.5}>
          {cupo && (
            <Box
              sx={{
                p: 2,
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Box>
                <Typography variant="caption" color="textSecondary">Grado / mención</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {solicitud.grado?.plan_estudio?.nombre
                    ? `${solicitud.grado.nombre} · ${solicitud.grado.plan_estudio.nombre}`
                    : solicitud.grado?.nombre}
                </Typography>
              </Box>
              <Typography variant="body2" color={cupo.disponible === 0 ? "warning.main" : "textSecondary"}>
                {cupo.cupos === null
                  ? `Cupos: sin límite (${cupo.aceptadas} acept.)`
                  : `Cupos: ${cupo.aceptadas} / ${cupo.cupos} (${cupo.disponible} disp.)`}
              </Typography>
            </Box>
          )}

          {repExistente && (
            <Alert severity={repExistente.trashed || repExistente.suspended ? "warning" : "info"}>
              {repExistente.trashed || repExistente.suspended
                ? `Ya existe la cuenta ${repExistente.username} (${repExistente.name}), pero está suspendida o dada de baja.`
                : `Ya existe la cuenta activa ${repExistente.username} (${repExistente.name}). Al aceptar se reutilizará${repExistente.tiene_rol_representante ? "." : " y se le asignará el rol representante."}`}
            </Alert>
          )}
          {correoAjeno && (
            <Alert severity="warning">
              El correo {correoAjeno.email} ya está registrado en otra cuenta ({correoAjeno.username} · {correoAjeno.name}).
            </Alert>
          )}
          {estExistente && (
            <Alert severity="error">
              Ya existe un estudiante registrado con la cédula {estExistente.cedula} ({estExistente.nombres} {estExistente.apellidos}).
            </Alert>
          )}

          {editing ? (
            <SolicitudEditForm
              solicitud={solicitud}
              grados={convData?.data?.cupos ?? []}
              onCancel={() => setEditing(false)}
              onSaved={() => setEditing(false)}
            />
          ) : (
            <>
              <Box sx={{ p: 2.5, bgcolor: "background.surface", border: 1, borderColor: "divider", borderRadius: 1 }}>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Datos del aspirante
                  </Typography>
                  {canRevisar && !solicitud.es_terminal && (
                    <Button size="small" startIcon={<EditOutlinedIcon />} onClick={() => setEditing(true)}>
                      Editar datos
                    </Button>
                  )}
                </Stack>
                <Grid container spacing={1.75}>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Nombre completo" value={solicitud.aspirante_nombre_completo} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Cédula" value={solicitud.aspirante_cedula ? `${solicitud.aspirante_nacionalidad}-${solicitud.aspirante_cedula}` : "Sin cédula"} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Fecha de nacimiento" value={formatDate(solicitud.aspirante_fecha_nacimiento)} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Sexo" value={solicitud.aspirante_sexo_label} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Lugar de nacimiento" value={[solicitud.aspirante_lugar_nacimiento, solicitud.aspirante_estado_nacimiento].filter(Boolean).join(", ")} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Plantel de procedencia" value={solicitud.plantel_procedencia} /></Grid>
                  <Grid size={12}><InfoBlock label="Dirección" value={solicitud.aspirante_direccion} /></Grid>
                  {solicitud.observaciones_postulante && (
                    <Grid size={12}><InfoBlock label="Observaciones del postulante" value={solicitud.observaciones_postulante} /></Grid>
                  )}
                </Grid>
              </Box>

              <Box sx={{ p: 2.5, bgcolor: "background.surface", border: 1, borderColor: "divider", borderRadius: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                  Datos del representante
                </Typography>
                <Grid container spacing={1.75}>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Nombre completo" value={solicitud.representante_nombre} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Cédula" value={solicitud.representante_cedula} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Correo" value={solicitud.representante_email} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Teléfono" value={solicitud.representante_telefono} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Parentesco" value={solicitud.parentesco_label} /></Grid>
                  <Grid size={{ xs: 12, sm: 6 }}><InfoBlock label="Registrada" value={formatDateTime(solicitud.created_at)} /></Grid>
                </Grid>
              </Box>
            </>
          )}

          {(solicitud.cita_at || solicitud.mensaje_representante || solicitud.observaciones_internas) && (
            <Box sx={{ p: 2.5, bgcolor: "background.surface", border: 1, borderColor: "divider", borderRadius: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                Seguimiento y notas
              </Typography>
              <Stack spacing={1.5}>
                {solicitud.cita_at && (
                  <InfoBlock
                    label="Cita de entrevista"
                    value={`${formatDateTime(solicitud.cita_at)}${solicitud.cita_lugar ? ` · ${solicitud.cita_lugar}` : ""}`}
                  />
                )}
                {solicitud.cita_notas && <InfoBlock label="Indicaciones de la cita" value={solicitud.cita_notas} />}
                {solicitud.mensaje_representante && <InfoBlock label="Mensaje al representante" value={solicitud.mensaje_representante} />}
                {solicitud.observaciones_internas && <InfoBlock label="Notas internas" value={solicitud.observaciones_internas} />}
              </Stack>
            </Box>
          )}

          {solicitud.estado === "aceptada" && (
            <Box sx={{ p: 2.5, bgcolor: "background.surface", border: 1, borderColor: "divider", borderRadius: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                Registros creados
              </Typography>
              <Divider sx={{ mb: 1.5 }} />
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoBlock
                    label="Representante en Gedure"
                    value={solicitud.representante_user ? `${solicitud.representante_user.name} (${solicitud.representante_user.username})` : null}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoBlock
                    label="Estudiante creado"
                    value={solicitud.estudiante ? `${solicitud.estudiante.nombres} ${solicitud.estudiante.apellidos} (${solicitud.estudiante.cedula})` : null}
                  />
                </Grid>
                <Grid size={12}>
                  <InfoBlock
                    label="Inscripción"
                    value={solicitud.inscripcion?.seccion ? `Sección ${solicitud.inscripcion.seccion.letra}` : "Sin sección asignada"}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </Stack>
      </Box>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          px: 3,
          py: 1.75,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          justifyContent: "flex-end",
          flexWrap: "wrap",
          rowGap: 1,
          flexShrink: 0,
        }}
      >
        {!solicitud.es_terminal && canRevisar && (
          <>
            <Button size="small" color="inherit" variant="outlined" onClick={() => onOpenEstado(solicitud)}>
              Estado
            </Button>
            <Button size="small" variant="outlined" onClick={() => onOpenCitar(solicitud)}>
              Citar
            </Button>
            <Button size="small" color="error" variant="outlined" onClick={() => onOpenRechazar(solicitud)}>
              Rechazar
            </Button>
          </>
        )}
        {!solicitud.es_terminal && canAceptar ? (
          <Button size="small" variant="contained" onClick={() => onOpenAceptar(solicitud)}>
            Aceptar solicitud
          </Button>
        ) : (
          <Button size="small" color="inherit" onClick={onClose}>
            Cerrar
          </Button>
        )}
      </Stack>
    </Box>
  );
}

export default function SolicitudDetallePanel({
  open,
  solicitudId,
  canRevisar,
  canAceptar,
  onClose,
  onOpenEstado,
  onOpenCitar,
  onOpenRechazar,
  onOpenAceptar,
}) {
  const { data, isLoading, isError, refetch } = useGetSolicitudQuery(solicitudId, {
    skip: !open || !solicitudId,
  });

  const solicitud = data?.data ?? null;

  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={TITLE_ID} width={640}>
      {isLoading ? (
        <Box sx={{ p: 3, bgcolor: "background.default", height: "100%" }}>
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={160} />
            <Skeleton variant="rounded" height={160} />
          </Stack>
        </Box>
      ) : isError || !solicitud ? (
        <Box sx={{ p: 3, bgcolor: "background.default", height: "100%" }}>
          <LoadError message="No pudimos cargar el expediente de la solicitud." onRetry={refetch} />
        </Box>
      ) : (
        <SolicitudDetalleContent
          key={solicitud.id}
          solicitud={solicitud}
          canRevisar={canRevisar}
          canAceptar={canAceptar}
          onClose={onClose}
          onOpenEstado={onOpenEstado}
          onOpenCitar={onOpenCitar}
          onOpenRechazar={onOpenRechazar}
          onOpenAceptar={onOpenAceptar}
        />
      )}
    </ResponsivePanel>
  );
}
