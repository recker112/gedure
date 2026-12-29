import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { notify } from "../../components/notify/notify";
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import SectionLabel from "../../components/ui/SectionLabel";
import { formatDateTime } from "../../components/utils/dates";
import { downloadBlob, openBlobInNewTab } from "../../components/utils/downloadBlob";
import { LAPSO_HASTA_LABELS } from "../documentos/documentosLabels";
import {
  useDescargarMiEstudianteBoletaMutation,
  useGetMiEstudianteBoletasQuery,
} from "./misEstudiantesApi";
import MorosidadAvisoCard from "./MorosidadAvisoCard";

export default function MiEstudianteBoletasSection({ estudianteId }) {
  const [busyAction, setBusyAction] = useState(null);
  const { data, isLoading, isError, refetch } = useGetMiEstudianteBoletasQuery(estudianteId);
  const [descargar] = useDescargarMiEstudianteBoletaMutation();

  const boletas = data?.items ?? [];
  const bloqueo = data?.bloqueo_morosidad ?? null;

  const handleOpenOrDownload = async (boleta, inline) => {
    setBusyAction(`${boleta.id}-${inline ? "ver" : "descargar"}`);
    try {
      const blob = await descargar({ estudianteId, boletaId: boleta.id, inline }).unwrap();
      const periodoSlug = String(boleta.periodo?.nombre ?? boleta.id).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const filename = `boleta-${periodoSlug}.pdf`;
      if (inline) openBlobInNewTab(blob, filename);
      else if (downloadBlob(blob, filename)) notify.success("Boleta descargada.");
    } catch {
      // Ya notificado por el endpoint.
    } finally {
      setBusyAction(null);
    }
  };

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={120} />
      </Stack>
    );
  }

  if (isError) {
    return <LoadError title="No se pudieron cargar las boletas" onRetry={refetch} />;
  }

  if (boletas.length === 0) {
    return (
      <Stack spacing={2}>
        <MorosidadAvisoCard bloqueo={bloqueo} />
        <EmptyState
          icon={PictureAsPdfOutlinedIcon}
          title="Aún no hay boletas publicadas"
          text="Cuando el plantel publique una boleta escolar podrás verla y descargarla en PDF desde aquí."
        />
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <MorosidadAvisoCard bloqueo={bloqueo} />
      {boletas.map((boleta) => {
        const corte = LAPSO_HASTA_LABELS[boleta.lapso_hasta] ?? `${boleta.lapso_hasta}.º lapso`;
        const disabled = boleta.descargable === false || Boolean(boleta.bloqueada);
        const loadingVer = busyAction === `${boleta.id}-ver`;
        const loadingDescargar = busyAction === `${boleta.id}-descargar`;

        return (
          <Box
            key={boleta.id}
            sx={{
              p: 2.5,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              bgcolor: "background.surface",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
            >
              <Box sx={{ minWidth: 0 }}>
                <SectionLabel sx={{ mb: 0.25 }}>{boleta.periodo?.nombre ?? "Periodo"}</SectionLabel>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {boleta.grado} {boleta.letra} · {boleta.plan}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.75, rowGap: 0.5 }}>
                  <Chip size="small" color="success" variant="outlined" label={corte} />
                  {boleta.bloqueada && (
                    <Chip size="small" color="error" variant="outlined" label="Retenida por mora" />
                  )}
                  {boleta.generada_at && (
                    <Typography variant="caption" color="textSecondary">
                      Generada: {formatDateTime(boleta.generada_at)}
                    </Typography>
                  )}
                </Stack>
                {boleta.observacion && (
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                    {boleta.observacion}
                  </Typography>
                )}
              </Box>

              <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap" }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<OpenInNewOutlinedIcon />}
                  disabled={disabled || loadingDescargar}
                  loading={loadingVer}
                  onClick={() => handleOpenOrDownload(boleta, true)}
                >
                  Ver PDF
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<FileDownloadOutlinedIcon />}
                  disabled={disabled || loadingVer}
                  loading={loadingDescargar}
                  onClick={() => handleOpenOrDownload(boleta, false)}
                >
                  Descargar PDF
                </Button>
              </Stack>
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}
