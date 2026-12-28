/**
 * React Router
 */
import { Link, useNavigate, useParams } from "react-router-dom";

/**
 * Redux
 */
import { useSelector } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { moduleUrl } from "../../../apps/moduleUrl";
import { notify } from "../../../components/notify/notify";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { formatDateTime } from "../../../components/utils/dates";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useRealtimeConnected } from "../../../hooks/realtime/useRealtimeConnected";
import {
  useConfirmarImportacionMutation,
  useDescargarErroresImportacionMutation,
  useDescartarImportacionMutation,
  useGetImportacionQuery,
  usuariosApi,
} from "../usuariosApi";
import {
  ESTADO_IMPORTACION_META,
  TIPO_BY_VALUE,
  isEstadoEnProceso,
} from "./importarMeta";
import ImportacionEstadoBanner from "./ImportacionEstadoBanner";
import ImportacionFilasTable from "./ImportacionFilasTable";
import ImportacionPreviewActions from "./ImportacionPreviewActions";
import ImportacionResumen from "./ImportacionResumen";

function ImportacionSkeleton() {
  return (
    <Box>
      <Skeleton width={180} height={20} />
      <Skeleton width="45%" height={36} sx={{ mt: 1 }} />
      <Skeleton width="35%" height={20} sx={{ mt: 0.75 }} />
      <Divider sx={{ my: 3, borderColor: "text.primary" }} />
      <Skeleton variant="rounded" height={110} />
    </Box>
  );
}

/**
 * Pantalla del asistente de una importación (`/gedure/usuarios/importar/:id`):
 * sondea mientras el archivo se valida o se aplica, coordina los banners de
 * estado, la vista previa con opciones de confirmación y el resultado final.
 */
export default function ImportacionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const importacionId = Number.parseInt(id ?? "", 10);
  const isValidId = Number.isInteger(importacionId) && importacionId > 0;
  useTitleHook(isValidId ? `Importación #${importacionId}` : "Importación");

  const cachedEstado = useSelector((state) =>
    isValidId
      ? usuariosApi.endpoints.getImportacion.select(importacionId)(state)?.data?.estado
      : undefined,
  );
  const realtimeConnected = useRealtimeConnected();
  const shouldPoll = isValidId && isEstadoEnProceso(cachedEstado) && !realtimeConnected;

  const { data: importacion, isLoading, isError, refetch } = useGetImportacionQuery(importacionId, {
    skip: !isValidId,
    pollingInterval: shouldPoll ? 4000 : 0,
  });

  const [confirmarImportacion, { isLoading: isConfirming }] = useConfirmarImportacionMutation();
  const [descartarImportacion, { isLoading: isDiscarding }] = useDescartarImportacionMutation();
  const [descargarErrores, { isLoading: isDownloadingErrors }] =
    useDescargarErroresImportacionMutation();

  const importarUrl = moduleUrl("usuarios", { path: "importar" });

  const handleConfirm = async ({ actualizar_existentes, enviar_activacion }) => {
    try {
      await confirmarImportacion({
        id: importacionId,
        actualizar_existentes,
        enviar_activacion,
      }).unwrap();
    } catch {
      // `confirmarImportacion` ya notificó el error vía `handleQueryError`.
    }
  };

  const handleDiscard = async () => {
    try {
      await descartarImportacion(importacionId).unwrap();
      navigate(importarUrl);
      return true;
    } catch {
      // `descartarImportacion` ya notificó el error vía `handleQueryError`.
      return false;
    }
  };

  const handleDownloadErrors = async () => {
    try {
      const blob = await descargarErrores(importacionId).unwrap();
      if (downloadBlob(blob, `errores_importacion_${importacionId}.csv`)) {
        notify.success("Archivo de errores descargado");
      }
    } catch {
      // `descargarErroresImportacion` ya notificó el error vía `handleQueryError`.
    }
  };

  let body;
  if (!isValidId) {
    body = (
      <LoadError
        title="Importación no válida"
        text="El identificador de la importación no es válido."
      />
    );
  } else if (isLoading) {
    body = <ImportacionSkeleton />;
  } else if (isError || !importacion) {
    body = (
      <LoadError
        title="No se pudo cargar la importación"
        text="Revisa tu conexión o comprueba que la importación exista."
        onRetry={refetch}
      />
    );
  } else {
    const estadoMeta = ESTADO_IMPORTACION_META[importacion.estado] ?? {
      label: importacion.estado,
      color: "default",
    };
    const tipoLabel = TIPO_BY_VALUE[importacion.tipo]?.label ?? importacion.tipo;
    const validas = importacion.resumen?.validas ?? 0;
    const fallidas = importacion.resumen?.fallidas ?? 0;
    const hasDownloadableErrors = (importacion.resumen?.con_error ?? 0) > 0 || fallidas > 0;
    const showResumen = importacion.estado === "validada" || importacion.estado === "completada";

    body = (
      <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
        >
          <Box sx={{ minWidth: 0 }}>
            <SectionLabel sx={{ mb: 0.5 }}>
              Importación #{importacion.id} · {tipoLabel}
            </SectionLabel>
            <Typography
              variant="h4"
              component="h1"
              sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15, wordBreak: "break-word" }}
            >
              {importacion.nombre_original}
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 14 }}>
              Subida el {formatDateTime(importacion.created_at)}
              {importacion.user?.name ? ` por ${importacion.user.name}` : ""}
            </Typography>
          </Box>

          <Chip
            label={estadoMeta.label}
            color={estadoMeta.color}
            variant="outlined"
            sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0 }}
          />
        </Stack>

        <Divider sx={{ my: 3, borderColor: "text.primary" }} />

        <ImportacionEstadoBanner
          estado={importacion.estado}
          error={importacion.error}
          fallidas={fallidas}
          isDiscarding={isDiscarding}
          onDiscard={handleDiscard}
        />

        {showResumen && (
          <Box>
            <ImportacionResumen
              tipo={importacion.tipo}
              estado={importacion.estado}
              resumen={importacion.resumen}
            />

            {importacion.estado === "validada" && (
              <ImportacionPreviewActions
                validas={validas}
                hasDownloadableErrors={hasDownloadableErrors}
                isConfirming={isConfirming}
                isDiscarding={isDiscarding}
                isDownloadingErrors={isDownloadingErrors}
                onConfirm={handleConfirm}
                onDiscard={handleDiscard}
                onDownloadErrors={handleDownloadErrors}
              />
            )}

            {importacion.estado === "completada" && hasDownloadableErrors && (
              <Stack direction="row" sx={{ mt: 2.5 }}>
                <Button
                  type="button"
                  variant="outlined"
                  size="small"
                  startIcon={<FileDownloadOutlinedIcon />}
                  loading={isDownloadingErrors}
                  onClick={handleDownloadErrors}
                >
                  Descargar errores
                </Button>
              </Stack>
            )}

            <ImportacionFilasTable
              key={`${importacion.id}-${importacion.estado}`}
              importacionId={importacion.id}
              tipo={importacion.tipo}
              estadoImportacion={importacion.estado}
              resumen={importacion.resumen}
            />
          </Box>
        )}
      </>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Button
          component={Link}
          to={importarUrl}
          size="small"
          color="inherit"
          startIcon={<ArrowBackIcon />}
        >
          Volver a importaciones
        </Button>
      </Box>
      {body}
    </Box>
  );
}
