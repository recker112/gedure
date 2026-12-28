import { useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useSearchParams } from "react-router-dom";
import { FormProvider, useForm } from "react-hook-form";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

import { InputHook } from "../../components/form/inputs/InputHook";

import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import PaginationBar from "../../components/ui/PaginationBar";
import SectionLabel from "../../components/ui/SectionLabel";
import { notify } from "../../components/notify/notify";
import { formatDateTime } from "../../components/utils/dates";
import useTitleHook from "../../hooks/utils/useTitleHook";
import {
  useCreateReporteAyudaMutation,
  useGetMisReportesAyudaQuery,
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

  const [createReporte, { isLoading: sending }] = useCreateReporteAyudaMutation();
  const { data, isLoading, isError, refetch } = useGetMisReportesAyudaQuery({ page, per_page: 10 });

  const methods = useForm({ defaultValues: DEFAULT_VALUES });
  const { handleSubmit, reset, setError } = methods;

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

  const reportes = data?.data ?? [];

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Panel · Soporte</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Ayuda y soporte
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Envía una duda, error o sugerencia al equipo del colegio y haz seguimiento a tus reportes.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={4}>
        <FormProvider {...methods}>
          <Box
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            sx={{
              p: { xs: 2, sm: 3 },
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              bgcolor: "background.surface",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Enviar un reporte
            </Typography>

            <InputHook name="categoria" label="Tipo de reporte" select size="small" fullWidth>
              <MenuItem value="duda">Duda</MenuItem>
              <MenuItem value="error">Error en la plataforma</MenuItem>
              <MenuItem value="sugerencia">Sugerencia</MenuItem>
            </InputHook>

            <InputHook
              name="asunto"
              label="Asunto"
              size="small"
              fullWidth
              rules={{
                required: "Indica un asunto breve.",
                maxLength: { value: 120, message: "Máximo 120 caracteres." },
              }}
            />

            <InputHook
              name="mensaje"
              label="Mensaje"
              multiline
              minRows={4}
              fullWidth
              rules={{
                required: "Describe tu consulta o problema.",
                maxLength: { value: 5000, message: "Máximo 5000 caracteres." },
              }}
            />

            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" disabled={sending} endIcon={<SendOutlinedIcon />}>
                {sending ? "Enviando..." : "Enviar reporte"}
              </Button>
            </Stack>
          </Box>
        </FormProvider>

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
    </Box>
  );
}
