import { useEffect, useRef } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { useRealtimeConnected } from "../../../hooks/realtime/useRealtimeConnected";
import { useGetDocumentoOficialQuery } from "../documentosApi";

/** Sigue el Resumen Final en cola (Reverb en vivo, respaldo 4 s si cae el socket). */
export default function DocumentoEnColaBanner({
  documentoInicial,
  onFinished,
  onDownload,
  downloading = false,
}) {
  const realtimeConnected = useRealtimeConnected();
  const initialActive = Boolean(documentoInicial?.en_curso);
  const { data: polled } = useGetDocumentoOficialQuery(documentoInicial?.id, {
    skip: !documentoInicial?.id || !initialActive,
    pollingInterval: initialActive && !realtimeConnected ? 4000 : 0,
  });

  const doc = polled?.id === documentoInicial?.id ? polled : documentoInicial;
  const enCurso = Boolean(doc?.en_curso);
  const prevRef = useRef(enCurso);

  useEffect(() => {
    if (prevRef.current && !enCurso) {
      onFinished?.(doc);
    }
    prevRef.current = enCurso;
  }, [enCurso, doc, onFinished]);

  if (!doc) return null;

  if (enCurso) {
    return (
      <Box
        role="status"
        sx={{
          p: 2,
          border: 1,
          borderColor: "info.main",
          borderRadius: 1.5,
          bgcolor: "background.surface",
        }}
      >
        <Stack spacing={1}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Generando Resumen Final en cola…
          </Typography>
          <LinearProgress
            aria-label="Generación de Resumen Final en progreso"
            sx={{ height: 6, borderRadius: 1 }}
          />
        </Stack>
      </Box>
    );
  }

  if (doc.estado === "completado") {
    return (
      <Alert
        severity="success"
        action={
          doc.descargable ? (
            <Button
              color="inherit"
              size="small"
              startIcon={<FileDownloadOutlinedIcon />}
              loading={downloading}
              onClick={() => onDownload?.(doc)}
            >
              Descargar .docx
            </Button>
          ) : undefined
        }
      >
        Resumen Final listo: <strong>{doc.nombre_descarga}</strong>.
      </Alert>
    );
  }

  if (doc.estado === "fallido") {
    return (
      <Alert severity="error">
        {doc.error || "No se pudo generar el Resumen Final solicitado."}
      </Alert>
    );
  }

  return null;
}
