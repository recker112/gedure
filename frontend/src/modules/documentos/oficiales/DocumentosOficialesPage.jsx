import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { notify } from "../../../components/notify/notify";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";
import { useGetPeriodosQuery } from "../../academico/academicoApi";
import { useGetEstudianteQuery } from "../../usuarios/usuariosApi";
import {
  useDescargarDocumentoOficialMutation,
  useEmitirConstanciaEstudiosMutation,
  useEmitirNotasCertificadasMutation,
  useEmitirResumenFinalMutation,
  useGetDocumentosOficialesQuery,
} from "../documentosApi";
import ConstanciaEstudiosDialog from "./ConstanciaEstudiosDialog";
import DocumentoEnColaBanner from "./DocumentoEnColaBanner";
import DocumentosHistorialTable from "./DocumentosHistorialTable";
import NotasCertificadasDialog from "./NotasCertificadasDialog";
import ResumenFinalDialog from "./ResumenFinalDialog";

function EmitCard({ icon: Icon, title, description, buttonLabel, onClick }) {
  return (
    <Box
      sx={{
        p: 2.25,
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 2,
      }}
    >
      <Box>
        <Icon color="primary" sx={{ fontSize: 26, mb: 1 }} />
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
          {description}
        </Typography>
      </Box>
      <Button variant="outlined" size="small" onClick={onClick} sx={{ alignSelf: "flex-start" }}>
        {buttonLabel}
      </Button>
    </Box>
  );
}

const DEFAULT_FILTERS = { tipo: "", periodo_escolar_id: "", estado: "", page: 1, per_page: 20 };

export default function DocumentosOficialesPage() {
  useTitleHook("Documentos oficiales");
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [docEnCola, setDocEnCola] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [resumenDlg, setResumenDlg] = useState({ open: false, openKey: 0 });
  const [notasDlg, setNotasDlg] = useState({ open: false, openKey: 0 });
  const [constanciaDlg, setConstanciaDlg] = useState({ open: false, openKey: 0 });

  const can = useCanAccess();
  const canGenerar = can({ permission: "documentos.oficial.generar" });
  const canPeriodos = can({ permission: "academico.periodo.show" });
  const canEstudiantes = can({ permission: "usuarios.estudiante.show" });

  const paramEstId = Number.parseInt(searchParams.get("estudiante_id") ?? "", 10) || null;
  const { data: estudianteParam = null } = useGetEstudianteQuery(paramEstId, {
    skip: !paramEstId || !canEstudiantes,
  });
  const { data: periodos = [] } = useGetPeriodosQuery(undefined, { skip: !canPeriodos });
  const defaultPeriodoId = periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? null;

  const { data: historial, isLoading, isError, refetch } = useGetDocumentosOficialesQuery({
    ...filters,
    ...(paramEstId ? { estudiante_id: paramEstId } : {}),
  });

  const [emitirResumen, { isLoading: emittingResumen }] = useEmitirResumenFinalMutation();
  const [emitirNotas, { isLoading: emittingNotas }] = useEmitirNotasCertificadasMutation();
  const [emitirConstancia, { isLoading: emittingConstancia }] = useEmitirConstanciaEstudiosMutation();
  const [descargar] = useDescargarDocumentoOficialMutation();

  const handleDownload = async (doc) => {
    setDownloadingId(doc.id);
    try {
      const blob = await descargar(doc.id).unwrap();
      if (downloadBlob(blob, doc.nombre_descarga || `documento-${doc.id}.docx`)) {
        notify.success("Documento descargado.");
      }
    } catch {
      // Ya notificado por el endpoint.
    } finally {
      setDownloadingId(null);
    }
  };

  const handleResumenSubmit = async (body, setError) => {
    const res = await emitirResumen({ body, setError });
    if (!res.error) {
      setDocEnCola(res.data?.data ?? null);
      setResumenDlg((prev) => ({ ...prev, open: false }));
    }
  };

  const handleNotasSubmit = async (body, setError) => {
    const res = await emitirNotas({ body, setError });
    if (!res.error) {
      setNotasDlg((prev) => ({ ...prev, open: false }));
      const doc = res.data?.data;
      if (doc?.id) await handleDownload(doc);
    }
  };

  const handleConstanciaSubmit = async (body, setError) => {
    const res = await emitirConstancia({ body, setError });
    if (!res.error) {
      setConstanciaDlg((prev) => ({ ...prev, open: false }));
      const doc = res.data?.data;
      if (doc?.id) await handleDownload(doc);
    }
  };

  const clearEstudianteParam = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("estudiante_id");
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Documentos</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Documentos oficiales
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Emite en formato Word (.docx) el Resumen Final de Evaluación, Notas Certificadas y Constancias de Estudios.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={3}>
        {estudianteParam && (
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Typography variant="body2" color="textSecondary">
              Estudiante seleccionado:
            </Typography>
            <Chip
              size="small"
              color="primary"
              label={`${estudianteParam.apellidos}, ${estudianteParam.nombres} (${estudianteParam.nacionalidad}-${estudianteParam.cedula})`}
              onDelete={clearEstudianteParam}
            />
          </Stack>
        )}

        {canGenerar && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" },
              gap: 2,
            }}
          >
            <EmitCard
              icon={AssessmentOutlinedIcon}
              title="Resumen Final de Evaluación"
              description="Se genera en cola por sección para Media Técnica o Primaria usando la plantilla oficial."
              buttonLabel="Emitir resumen"
              onClick={() => setResumenDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            />
            <EmitCard
              icon={WorkspacePremiumOutlinedIcon}
              title="Notas Certificadas"
              description="Certificación histórica de calificaciones en Media Técnica lista para descargar al instante."
              buttonLabel="Emitir notas"
              onClick={() => setNotasDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            />
            <EmitCard
              icon={BadgeOutlinedIcon}
              title="Constancia de Estudios"
              description="Constancia de inscripción activa para el periodo escolar con destinatario y motivo opcionales."
              buttonLabel="Emitir constancia"
              onClick={() => setConstanciaDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            />
          </Box>
        )}

        <DocumentoEnColaBanner
          documentoInicial={docEnCola}
          downloading={Boolean(docEnCola && downloadingId === docEnCola.id)}
          onDownload={handleDownload}
          onFinished={() => refetch()}
        />

        <Box>
          <SectionLabel sx={{ mb: 1.5 }}>Historial de documentos emitidos</SectionLabel>
          {isLoading ? (
            <Skeleton variant="rounded" height={240} />
          ) : isError || !historial ? (
            <LoadError title="No se pudo cargar el historial de documentos" onRetry={refetch} />
          ) : (
            <DocumentosHistorialTable
              items={historial.items}
              meta={historial.meta}
              periodos={periodos}
              filters={filters}
              downloadingId={downloadingId}
              onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: 1 }))}
              onResetFilters={() => setFilters({ ...DEFAULT_FILTERS, per_page: filters.per_page })}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              onPerPageChange={(perPage) => setFilters((prev) => ({ ...prev, per_page: perPage, page: 1 }))}
              onDownload={handleDownload}
            />
          )}
        </Box>
      </Stack>

      <ResumenFinalDialog
        openKey={resumenDlg.openKey}
        open={resumenDlg.open}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        loading={emittingResumen}
        onSubmit={handleResumenSubmit}
        onClose={() => setResumenDlg((prev) => ({ ...prev, open: false }))}
      />

      <NotasCertificadasDialog
        openKey={notasDlg.openKey}
        open={notasDlg.open}
        periodos={periodos}
        initialStudent={estudianteParam}
        loading={emittingNotas}
        onSubmit={handleNotasSubmit}
        onClose={() => setNotasDlg((prev) => ({ ...prev, open: false }))}
      />

      <ConstanciaEstudiosDialog
        openKey={constanciaDlg.openKey}
        open={constanciaDlg.open}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        initialStudent={estudianteParam}
        loading={emittingConstancia}
        onSubmit={handleConstanciaSubmit}
        onClose={() => setConstanciaDlg((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
