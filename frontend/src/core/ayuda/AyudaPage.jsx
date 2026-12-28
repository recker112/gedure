import { useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useSearchParams } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import SectionLabel from "../../components/ui/SectionLabel";
import { notify } from "../../components/notify/notify";
import { formatDateTime } from "../../components/utils/dates";
import { useTour } from "../../hooks/tour/useTour";
import useTitleHook from "../../hooks/utils/useTitleHook";
import {
  useCreateReporteAyudaMutation,
  useGetMisReportesAyudaQuery,
  useResetToursMutation,
} from "../../modules/comunicacion/api/comunicacionApi";
import { CATEGORIA_SOPORTE_META, ESTADO_SOPORTE_META } from "../../modules/comunicacion/comunicacionLabels";
import { handleQueryError } from "../../store/services/ReduxDefault";

const DEFAULT_VALUES = { categoria: "duda", asunto: "", mensaje: "" };

export default function AyudaPage() {
  useTitleHook("Ayuda y soporte");
  const dispatch = useDispatch();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const highlightId = Number(searchParams.get("reporte") ?? 0);
  const rutaOrigen = location.state?.from ?? location.pathname;

  const [page, setPage] = useState(1);
  const [resetOpen, setResetOpen] = useState(false);

  const { available: tours, isSeen, start: startTour } = useTour();
  const [createReporte, { isLoading: sending }] = useCreateReporteAyudaMutation();
  const [resetTours, { isLoading: resetting }] = useResetToursMutation();
  const { data, isLoading, isError, refetch } = useGetMisReportesAyudaQuery({ page, per_page: 10 });

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: DEFAULT_VALUES });

  const onSubmit = async (values) => {
    try {
      const res = await createReporte({
        categoria: values.categoria,
        asunto: values.asunto.trim(),
        mensaje: values.mensaje.trim(),
        ruta_origen: rutaOrigen,
      }).unwrap();
      reset(DEFAULT_VALUES);
      notify.success(`Reporte enviado (${res?.data?.codigo ?? ""}).`.replace(" ()", ""));
    } catch (err) {
      handleQueryError({ error: err }, dispatch, setError);
    }
  };

  const handleResetTours = async () => {
    try {
      await resetTours().unwrap();
      setResetOpen(false);
      notify.success("Se reiniciaron tus guías interactivas.");
    } catch (err) {
      handleQueryError({ error: err }, dispatch);
    }
  };

  const reportes = data?.data ?? [];

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Panel · Soporte</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Ayuda y soporte
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Envía un reporte o sugerencia al equipo del colegio y repite las guías interactivas cuando lo necesites.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={4}>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Box
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            sx={{ p: { xs: 2, sm: 3 }, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface", display: "flex", flexDirection: "column", gap: 2 }}
          >
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Enviar un reporte
            </Typography>

            <Controller
              name="categoria"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Tipo de reporte" size="small" fullWidth>
                  <MenuItem value="duda">Duda</MenuItem>
                  <MenuItem value="error">Error en la plataforma</MenuItem>
                  <MenuItem value="sugerencia">Sugerencia</MenuItem>
                </TextField>
              )}
            />

            <Controller
              name="asunto"
              control={control}
              rules={{ required: "Indica un asunto breve.", maxLength: { value: 120, message: "Máximo 120 caracteres." } }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Asunto"
                  required
                  size="small"
                  fullWidth
                  error={Boolean(errors.asunto)}
                  helperText={errors.asunto?.message}
                />
              )}
            />

            <Controller
              name="mensaje"
              control={control}
              rules={{ required: "Describe tu consulta o problema.", maxLength: { value: 5000, message: "Máximo 5000 caracteres." } }}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Mensaje"
                  required
                  multiline
                  minRows={4}
                  fullWidth
                  error={Boolean(errors.mensaje)}
                  helperText={errors.mensaje?.message}
                />
              )}
            />

            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" disabled={sending} endIcon={<SendOutlinedIcon />}>
                {sending ? "Enviando..." : "Enviar reporte"}
              </Button>
            </Stack>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Box sx={{ p: { xs: 2, sm: 3 }, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.surface", display: "flex", flexDirection: "column", gap: 2 }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
                Guías interactivas
              </Typography>
              <Button size="small" color="inherit" startIcon={<RestartAltIcon />} onClick={() => setResetOpen(true)}>
                Reiniciar guías
              </Button>
            </Stack>

            {tours.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                No hay guías disponibles para tu cuenta en este dispositivo.
              </Typography>
            ) : (
              <Stack spacing={1.25}>
                {tours.map((tour) => {
                  const seen = isSeen(tour.key);
                  return (
                    <Box key={tour.key} sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1 }}>
                      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1, mb: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {tour.title}
                        </Typography>
                        <Chip size="small" label={seen ? "Vista" : "Pendiente"} color={seen ? "success" : "default"} variant={seen ? "filled" : "outlined"} />
                      </Stack>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 1 }}>
                        {tour.description}
                      </Typography>
                      <Button size="small" variant="outlined" startIcon={<PlayArrowOutlinedIcon />} onClick={() => startTour(tour.key)}>
                        {seen ? "Repetir guía" : "Iniciar guía"}
                      </Button>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Grid>
      </Grid>

      <Divider />

      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
          Mis reportes
        </Typography>

        {isLoading ? (
          <Stack spacing={1.25}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={74} variant="rounded" />
            ))}
          </Stack>
        ) : isError ? (
          <LoadError message="No pudimos cargar tus reportes." onRetry={refetch} />
        ) : reportes.length === 0 ? (
          <EmptyState title="Aún no has enviado reportes" text="Cuando envíes una duda o incidencia, podrás seguir su estado aquí." />
        ) : (
          <>
            <Stack spacing={1.5}>
              {reportes.map((item) => {
                const cMeta = CATEGORIA_SOPORTE_META[item.categoria] ?? { label: item.categoria, color: "default" };
                const eMeta = ESTADO_SOPORTE_META[item.estado] ?? { label: item.estado, color: "default" };
                const highlighted = highlightId === item.id;
                return (
                  <Box
                    key={item.id}
                    sx={{
                      p: 2,
                      border: 1,
                      borderColor: highlighted ? "primary.main" : "divider",
                      borderRadius: 1,
                      bgcolor: "background.surface",
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {item.codigo}
                        </Typography>
                        <Chip size="small" label={cMeta.label} color={cMeta.color} variant="outlined" />
                        <Chip size="small" label={eMeta.label} color={eMeta.color} />
                      </Stack>
                      <Typography variant="caption" color="textSecondary">
                        {formatDateTime(item.created_at)}
                      </Typography>
                    </Stack>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {item.asunto}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                      {item.mensaje}
                    </Typography>
                    {item.respuesta && (
                      <Alert severity="success" sx={{ mt: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, display: "block" }}>
                          Respuesta de soporte{item.atendido_por ? ` (${item.atendido_por.name})` : ""}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                          {item.respuesta}
                        </Typography>
                      </Alert>
                    )}
                  </Box>
                );
              })}
            </Stack>

            {data?.meta && (
              <PaginationBar
                meta={data.meta}
                page={page}
                perPage={10}
                perPageOptions={[10]}
                noun="reportes"
                selectId="ayuda-reportes-per-page"
                onPageChange={setPage}
                onPerPageChange={() => {}}
              />
            )}
          </>
        )}
      </Box>

      </Stack>

      <ConfirmDialog
        open={resetOpen}
        title="Reiniciar guías interactivas"
        text="Todas las guías volverán a figurar como pendientes para que puedas recorrerlas nuevamente."
        confirmLabel="Reiniciar"
        color="primary"
        loading={resetting}
        onConfirm={handleResetTours}
        onClose={() => setResetOpen(false)}
      />
    </Box>
  );
}
