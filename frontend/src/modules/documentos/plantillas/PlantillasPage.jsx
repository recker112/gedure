/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { downloadBlob } from "../../../components/utils/downloadBlob";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import {
  useDescargarPlantillaDocumentoMutation,
  useGetPlantillasQuery,
  useRestaurarPlantillaBaseMutation,
  useSubirPlantillaArchivoMutation,
} from "../documentosApi";
import MarcadoresDialog from "./MarcadoresDialog";
import PlantillaCard from "./PlantillaCard";
import SubirPlantillaDialog from "./SubirPlantillaDialog";

/**
 * Pantalla de gestión de plantillas Word (`.docx`) oficiales del MPPE y
 * constancias (`/gedure/documentos/plantillas`).
 */
export default function PlantillasPage() {
  useTitleHook("Plantillas Word");

  const [marcadoresDialog, setMarcadoresDialog] = useState({ open: false, plantilla: null });
  const [subirDialog, setSubirDialog] = useState({ open: false, plantilla: null });
  const [restaurarDialog, setRestaurarDialog] = useState({ open: false, plantilla: null });
  const [downloading, setDownloading] = useState(null);

  const { data: plantillas = [], isLoading, isError, refetch } = useGetPlantillasQuery();
  const [subirArchivo, { isLoading: subiendo }] = useSubirPlantillaArchivoMutation();
  const [restaurarBase, { isLoading: restaurando }] = useRestaurarPlantillaBaseMutation();
  const [descargar] = useDescargarPlantillaDocumentoMutation();

  const handleDownload = async (plantilla, base = false) => {
    setDownloading({ id: plantilla.id, base });
    try {
      const blob = await descargar({ plantillaId: plantilla.id, base }).unwrap();
      const baseName = `${plantilla.tipo}_${plantilla.ambito}.docx`;
      const filename = base ? baseName : plantilla.nombre_original || baseName;
      if (downloadBlob(blob, filename)) notify.success("Plantilla descargada.");
    } catch {
      // `descargarPlantillaDocumento` ya notificó el error vía `handleQueryError`.
    } finally {
      setDownloading(null);
    }
  };

  const handleUpload = async (archivo, setError) => {
    if (!subirDialog.plantilla || !archivo) return false;
    const res = await subirArchivo({ plantillaId: subirDialog.plantilla.id, archivo, setError });
    if (!res.error) {
      setSubirDialog((prev) => ({ ...prev, open: false }));
      return true;
    }
    return false;
  };

  const handleConfirmRestore = async () => {
    if (!restaurarDialog.plantilla) return;
    const res = await restaurarBase(restaurarDialog.plantilla.id);
    if (!res.error) setRestaurarDialog((prev) => ({ ...prev, open: false }));
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Documentos</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Plantillas Word
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Administra las 4 plantillas .docx oficiales del MPPE y sus marcadores {"${...}"} para la emisión de
          documentos.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
            gap: 2.5,
          }}
        >
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} variant="rounded" height={230} />
          ))}
        </Box>
      ) : isError ? (
        <LoadError title="No se pudieron cargar las plantillas Word" onRetry={refetch} />
      ) : plantillas.length === 0 ? (
        <EmptyState
          icon={ArticleOutlinedIcon}
          title="No hay plantillas disponibles"
          text="Cuando el catálogo de plantillas esté disponible podrás gestionarlas desde aquí."
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
            gap: 2.5,
          }}
        >
          {plantillas.map((plantilla) => (
            <PlantillaCard
              key={plantilla.id}
              plantilla={plantilla}
              downloadingActual={downloading?.id === plantilla.id && !downloading?.base}
              downloadingBase={downloading?.id === plantilla.id && Boolean(downloading?.base)}
              onUpload={() => setSubirDialog({ open: true, plantilla })}
              onViewMarkers={() => setMarcadoresDialog({ open: true, plantilla })}
              onDownloadActual={() => handleDownload(plantilla, false)}
              onDownloadBase={() => handleDownload(plantilla, true)}
              onRestore={() => setRestaurarDialog({ open: true, plantilla })}
            />
          ))}
        </Box>
      )}

      <SubirPlantillaDialog
        open={subirDialog.open}
        plantilla={subirDialog.plantilla}
        loading={subiendo}
        onSubmit={handleUpload}
        onClose={() => setSubirDialog((prev) => ({ ...prev, open: false }))}
      />

      <MarcadoresDialog
        open={marcadoresDialog.open}
        plantilla={marcadoresDialog.plantilla}
        onClose={() => setMarcadoresDialog((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={restaurarDialog.open}
        title="Restaurar plantilla base"
        text={
          restaurarDialog.plantilla
            ? `Se eliminará la versión personalizada de «${restaurarDialog.plantilla.nombre}» y volverá a utilizarse la plantilla base del sistema.`
            : ""
        }
        confirmLabel="Restaurar base"
        color="warning"
        loading={restaurando}
        onConfirm={handleConfirmRestore}
        onClose={() => setRestaurarDialog((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
