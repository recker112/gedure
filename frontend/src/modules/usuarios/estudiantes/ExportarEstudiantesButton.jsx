/**
 * MUI
 */
import Button from "@mui/material/Button";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

/**
 * Components
 */
import { notify } from "../../../components/notify/notify";

/**
 * Module
 */
import { useExportarEstudiantesMutation } from "../usuariosApi";
import { toExportEstudiantesArgs } from "./estudiantesFilters";

/**
 * Descarga `GET /estudiantes/exportar` con los filtros activos del listado.
 */
export default function ExportarEstudiantesButton({ filters }) {
  const [exportar, { isLoading }] = useExportarEstudiantesMutation();

  const handleExport = async () => {
    try {
      const blob = await exportar(toExportEstudiantesArgs(filters)).unwrap();
      if (!(blob instanceof Blob)) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "estudiantes.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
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
