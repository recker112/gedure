/**
 * React
 */
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import PageHeader from "../../../components/ui/PageHeader";
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDateTime } from "../../../components/utils/dates";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { backendText, handleQueryError } from "../../../store/services/ReduxDefault";
import { useConsultarSolicitudPublicaMutation } from "../api/preseleccionApi";
import { ESTADO_SOLICITUD_META } from "../preseleccionLabels";

const BORDER_COLOR_BY_STATE = {
  pendiente: "warning.main",
  en_revision: "info.main",
  citado: "primary.main",
  lista_espera: "secondary.main",
  aceptada: "success.main",
  rechazada: "error.main",
  cancelada: "divider",
};

/**
 * Consulta pública de estado de solicitud por código + cédula del representante (`POST`).
 */
export default function ConsultarSolicitudPage() {
  useTitleHook("Consultar preselección");
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [consultar, { isLoading }] = useConsultarSolicitudPublicaMutation();
  const [resultado, setResultado] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const methods = useForm({
    defaultValues: {
      codigo: searchParams.get("codigo") ?? "",
      representante_cedula: "",
    },
  });
  const { handleSubmit, setError, clearErrors } = methods;

  const onSubmit = async (values) => {
    setFeedback(null);
    setResultado(null);
    clearErrors();

    try {
      const response = await consultar(values).unwrap();
      setResultado(response?.data ?? null);
    } catch (err) {
      if (err?.status === 404) {
        setFeedback({
          severity: "warning",
          text: err?.data?.msg ?? "No encontramos una solicitud con ese código y cédula de representante.",
        });
        return;
      }

      handleQueryError({ error: err }, dispatch, setError);
      if (err?.status === 429) {
        setFeedback({
          severity: "error",
          text: backendText(429, err?.data) ?? "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
        });
      }
    }
  };

  const estadoMeta = resultado ? (ESTADO_SOLICITUD_META[resultado.estado] ?? { label: resultado.estado_label, color: "default" }) : null;

  return (
    <>
      <PageHeader
        eyebrow="Seguimiento"
        title="Consultar solicitud de preselección"
        description="Ingresa tu código de seguimiento y la cédula del representante para ver el estado actualizado."
      />

      <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack spacing={3}>
          <Box>
            <Button component={Link} to="/preseleccion" startIcon={<ArrowBackIcon />} size="small">
              Volver a preselección
            </Button>
          </Box>

          <Box
            sx={{
              p: { xs: 2.5, md: 4 },
              bgcolor: "background.surface",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
            }}
          >
            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(onSubmit)} aria-label="Consultar solicitud de preselección" noValidate>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook
                      name="codigo"
                      label="Código de seguimiento"
                      placeholder="PRE-2026-0001"
                      fullWidth
                      rules={{ required: "Ingresa el código de seguimiento." }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InputHook
                      name="representante_cedula"
                      label="Cédula del representante"
                      placeholder="Ej. V-12345678"
                      fullWidth
                      rules={{ required: "Ingresa la cédula del representante." }}
                    />
                  </Grid>
                  <Grid size={12} sx={{ display: "flex", justifyContent: "flex-end" }}>
                    <Button type="submit" variant="contained" disabled={isLoading} startIcon={<SearchIcon />}>
                      {isLoading ? "Consultando..." : "Consultar estado"}
                    </Button>
                  </Grid>
                </Grid>
              </form>
            </FormProvider>
          </Box>

          {feedback && (
            <Alert severity={feedback.severity} role="alert">
              {feedback.text}
            </Alert>
          )}

          {resultado && (
            <Box
              role="status"
              sx={{
                p: { xs: 2.5, md: 4 },
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderLeft: 4,
                borderLeftColor: BORDER_COLOR_BY_STATE[resultado.estado] ?? "primary.main",
                borderRadius: 1,
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2 }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <SectionLabel>Solicitud</SectionLabel>
                  <Typography variant="h5" component="h2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                    {resultado.codigo}
                  </Typography>
                </Box>
                <Chip label={resultado.estado_label || estadoMeta?.label} color={estadoMeta?.color ?? "default"} />
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="textSecondary">Aspirante</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{resultado.aspirante_nombres}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="textSecondary">Grado / mención</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {resultado.plan_nombre ? `${resultado.grado_nombre} · ${resultado.plan_nombre}` : resultado.grado_nombre}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="textSecondary">Convocatoria</Typography>
                  <Typography variant="body2">
                    {resultado.convocatoria_titulo}
                    {resultado.periodo_nombre ? ` (${resultado.periodo_nombre})` : ""}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="textSecondary">Fecha de registro</Typography>
                  <Typography variant="body2">{formatDateTime(resultado.created_at)}</Typography>
                </Grid>
              </Grid>

              {resultado.cita_at && (
                <Box
                  sx={{
                    mt: 3,
                    p: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    bgcolor: "background.default",
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
                    <EventOutlinedIcon fontSize="small" color="primary" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Cita de entrevista
                    </Typography>
                  </Stack>
                  <Typography variant="body2">
                    <strong>Fecha y hora:</strong> {formatDateTime(resultado.cita_at)}
                  </Typography>
                  {resultado.cita_lugar && (
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      <strong>Lugar:</strong> {resultado.cita_lugar}
                    </Typography>
                  )}
                  {resultado.cita_notas && (
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 1, whiteSpace: "pre-line" }}>
                      {resultado.cita_notas}
                    </Typography>
                  )}
                </Box>
              )}

              {resultado.mensaje_representante && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                    Mensaje del plantel
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "pre-line" }}>
                    {resultado.mensaje_representante}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Stack>
      </Container>
    </>
  );
}
