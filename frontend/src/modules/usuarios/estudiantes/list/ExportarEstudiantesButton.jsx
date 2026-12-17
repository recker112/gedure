/**
 * MUI
 */
import Button from "@mui/material/Button";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { notify } from "../../../../components/notify/notify";
import { downloadBlob } from "../../../../components/utils/downloadBlob";

/**
 * Module
 */
import { useExportarEstudiantesMutation } from "../../usuariosApi";
import { toExportEstudiantesArgs } from "../estudiantesFilters";

/**
 * Descarga `GET /estudiantes/exportar` con los filtros activos del listado.
 */
export default function ExportarEstudiantesButton({ filters }) {
  const [exportar, { isLoading }] = useExportarEstudiantesMutation();

  const handleExport = async () => {
    try {
      const blob = await exportar(toExportEstudiantesArgs(filters)).unwrap();
      if (!downloadBlob(blob, "estudiantes.xlsx")) return;
      notify.success("Archivo Excel descargado");
    } catch {
      // `exportarEstudiantes` ya notificó el error vía `handleQueryError`.
    }
  };

  return (
    <Button
      type="button"
      variant="outlined"
      size="small"
      startIcon={<FileDownloadOutlinedIcon />}
      loading={isLoading}
      onClick={handleExport}
    >
      Exportar a Excel
    </Button>
  );
}
