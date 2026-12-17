/**
 * React
 */
import { useState } from "react";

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
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { moduleUrl } from "../../../apps/moduleUrl";
import { notify } from "../../../components/notify/notify";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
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
  formatImportDate,
  isEstadoEnProceso,
} from "./importarMeta";
import ImportacionFilasTable from "./ImportacionFilasTable";
import ImportacionResumen from "./ImportacionResumen";

const POLLING_INTERVAL_MS = 2000;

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
 * sondea mientras el archivo se valida o se aplica, muestra la vista previa con
 * opciones de confirmación, permite descargar errores o descartar, y presenta el
 * resultado final al completarse.
 */
export default function ImportacionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const importacionId = Number.parseInt(id ?? "", 10);
  const isValidId = Number.isInteger(importacionId) && importacionId > 0;

  useTitleHook(isValidId ? `Importación #${importacionId}` : "Importación");

  const [actualizarExistentes, setActualizarExistentes] = useState(false);
  const [enviarActivacion, setEnviarActivacion] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const cachedEstado = useSelector((state) =>
    isValidId
      ? usuariosApi.endpoints.getImportacion.select(importacionId)(state)?.data?.estado
      : undefined,
  );
  const shouldPoll = isValidId && isEstadoEnProceso(cachedEstado);

  const {
    data: importacion,
    isLoading,
    isError,
    refetch,
  } = useGetImportacionQuery(importacionId, {
    skip: !isValidId,
    pollingInterval: shouldPoll ? POLLING_INTERVAL_MS : 0,
  });

  const [confirmarImportacion, { isLoading: isConfirming }] = useConfirmarImportacionMutation();
  const [descartarImportacion, { isLoading: isDiscarding }] = useDescartarImportacionMutation();
  const [descargarErrores, { isLoading: isDownloadingErrors }] =
    useDescargarErroresImportacionMutation();

  const importarUrl = moduleUrl("usuarios", { path: "importar" });

  const handleConfirm = async () => {
    try {
      await confirmarImportacion({
        id: importacionId,
        actualizar_existentes: actualizarExistentes,
        enviar_activacion: enviarActivacion,
      }).unwrap();
    } catch {
      // `confirmarImportacion` ya notificó el error vía `handleQueryError`.
    }
  };

  const handleDiscard = async () => {
    try {
      await descartarImportacion(importacionId).unwrap();
      setDiscardOpen(false);
      navigate(importarUrl);
    } catch {
      // `descartarImportacion` ya notificó el error vía `handleQueryError`.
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

  const backButton = (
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
  );

  if (!isValidId) {
    return (
      <Box>
        {backButton}
        <LoadError
          title="Importación no válida"
          text="El identificador de la importación no es válido."
        />
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box>
        {backButton}
        <ImportacionSkeleton />
      </Box>
    );
  }

  if (isError || !importacion) {
    return (
      <Box>
        {backButton}
        <LoadError
          title="No se pudo cargar la importación"
          text="Revisa tu conexión o comprueba que la importación exista."
          onRetry={refetch}
        />
      </Box>
    );
  }

  const estadoMeta = ESTADO_IMPORTACION_META[importacion.estado] ?? {
    label: importacion.estado,
    color: "default",
  };
  const tipoLabel = TIPO_BY_VALUE[importacion.tipo]?.label ?? importacion.tipo;
  const enProceso = isEstadoEnProceso(importacion.estado);
  const validas = importacion.resumen?.validas ?? 0;
  const conError = importacion.resumen?.con_error ?? 0;
  const fallidas = importacion.resumen?.fallidas ?? 0;
  const hasDownloadableErrors = conError > 0 || fallidas > 0;

  return (
    <Box>
      {backButton}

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
            Subida el {formatImportDate(importacion.created_at)}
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

      {enProceso && (
        <Box
          role="status"
          sx={{
            p: 2.5,
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
            bgcolor: "background.paper",
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {importacion.estado === "validando"
              ? "Validando el archivo..."
              : "Aplicando la importación..."}
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            {importacion.estado === "validando"
              ? "Estamos revisando las cabeceras y cada fila del archivo. Esta pantalla se actualiza automáticamente."
              : "Estamos creando y actualizando los registros aprobados. Esta pantalla se actualiza automáticamente."}
          </Typography>
          <LinearProgress sx={{ mt: 2 }} />
        </Box>
      )}

      {importacion.estado === "fallida" && (
        <Stack spacing={2}>
          <Alert severity="error">
            {importacion.error || "No se pudo procesar el archivo de importación."}
          </Alert>
          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlinedIcon />}
              disabled={isDiscarding}
              onClick={() => setDiscardOpen(true)}
            >
              Descartar
            </Button>
          </Stack>
        </Stack>
      )}

      {importacion.estado === "descartada" && (
        <Alert severity="info">
          Esta importación fue descartada y su archivo se eliminó del servidor.
        </Alert>
      )}

      {importacion.estado === "validada" && (
        <Box>
          <ImportacionResumen
            tipo={importacion.tipo}
            estado={importacion.estado}
            resumen={importacion.resumen}
          />

          <Box
            sx={{
              mt: 3,
              p: 2.5,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              bgcolor: "background.paper",
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.25 }}>
              Opciones antes de confirmar
            </Typography>

            <Stack spacing={1}>
              <Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={actualizarExistentes}
                      onChange={(event) => setActualizarExistentes(event.target.checked)}
                      disabled={isConfirming || isDiscarding}
                    />
                  }
                  label="Actualizar registros existentes"
                />
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={{ display: "block", pl: 3.5 }}
                >
                  Si una cédula ya existe, actualiza sus datos con los del archivo. Sin marcar, solo
                  se agregan roles o vínculos faltantes.
                </Typography>
              </Box>

              <Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={enviarActivacion}
                      onChange={(event) => setEnviarActivacion(event.target.checked)}
                      disabled={isConfirming || isDiscarding}
                    />
                  }
                  label="Enviar enlace de activación a las cuentas nuevas"
                />
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={{ display: "block", pl: 3.5 }}
                >
                  Envía un correo a cada persona nueva para que elija su contraseña.
                </Typography>
              </Box>
            </Stack>

            {validas === 0 && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                No hay filas válidas para importar. Corrige el archivo y vuelve a subirlo.
              </Alert>
            )}

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.25}
              sx={{
                mt: 2.5,
                pt: 2,
                borderTop: 1,
                borderColor: "divider",
                justifyContent: "space-between",
                alignItems: { sm: "center" },
              }}
            >
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                {hasDownloadableErrors && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<FileDownloadOutlinedIcon />}
                    loading={isDownloadingErrors}
                    disabled={isConfirming || isDiscarding}
                    onClick={handleDownloadErrors}
                  >
                    Descargar errores
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outlined"
                  color="error"
                  size="small"
                  startIcon={<DeleteOutlinedIcon />}
                  disabled={isConfirming || isDiscarding}
                  onClick={() => setDiscardOpen(true)}
                >
                  Descartar
                </Button>
              </Stack>

              <Button
                type="button"
                variant="contained"
                startIcon={<CheckCircleOutlinedIcon />}
                loading={isConfirming}
                disabled={validas === 0 || isConfirming || isDiscarding}
                onClick={handleConfirm}
              >
                {`Confirmar importación (${validas} ${validas === 1 ? "fila" : "filas"})`}
              </Button>
            </Stack>
          </Box>

          <ImportacionFilasTable
            key={`${importacion.id}-${importacion.estado}`}
            importacionId={importacion.id}
            tipo={importacion.tipo}
            estadoImportacion={importacion.estado}
            resumen={importacion.resumen}
          />
        </Box>
      )}

      {importacion.estado === "completada" && (
        <Box>
          <Alert severity={fallidas > 0 ? "warning" : "success"} sx={{ mb: 2.5 }}>
            {fallidas > 0
              ? `Importación completada con ${fallidas} ${fallidas === 1 ? "fila fallida" : "filas fallidas"}. Puedes descargar el CSV de errores para revisarlas.`
              : "Importación completada correctamente."}
          </Alert>

          <ImportacionResumen
            tipo={importacion.tipo}
            estado={importacion.estado}
            resumen={importacion.resumen}
          />

          {hasDownloadableErrors && (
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

      <ConfirmDialog
        open={discardOpen}
        title="Descartar importación"
        text="Se eliminará el archivo subido y esta importación quedará descartada. No se modificará ningún usuario ni estudiante."
        confirmLabel="Descartar"
        color="error"
        loading={isDiscarding}
        onConfirm={handleDiscard}
        onClose={() => setDiscardOpen(false)}
      />
    </Box>
  );
}
