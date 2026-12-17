/**
 * React
 */
import { useRef } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Components
 */
import EmptyState from "../../../../components/ui/EmptyState";
import LoadError from "../../../../components/ui/LoadError";
import ResponsivePanel from "../../../../components/ui/ResponsivePanel";

/**
 * Module
 */
import { useGetEstudianteQuery } from "../../usuariosApi";
import EstudiantePanelForm from "./EstudiantePanelForm";

const TITLE_ID = "estudiante-ficha-titulo";

function PanelLoader({ bodyRef, estudianteId, initialEstudiante, onClose }) {
  const { data, isLoading, isError, error, refetch } = useGetEstudianteQuery(estudianteId);
  const estudiante = data ?? initialEstudiante ?? null;
  const notFound = isError && error?.status === 404;

  if (!estudiante && isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 3 }}>
          <Skeleton width={180} height={28} />
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Skeleton height={44} sx={{ mb: 2 }} />
        <Skeleton height={220} />
      </Box>
    );
  }

  if (notFound) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Estudiante no encontrado
          </Typography>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <EmptyState
          dense
          icon={SchoolOutlinedIcon}
          title="No se encontró este estudiante"
          text="El registro solicitado no existe o ya fue eliminado."
        />
      </Box>
    );
  }

  if (!estudiante && isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Ficha de estudiante
          </Typography>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <LoadError
          dense
          title="No se pudo cargar la ficha"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      </Box>
    );
  }

  if (!estudiante) return null;

  return (
    <EstudiantePanelForm
      key={estudiante.id}
      ref={bodyRef}
      titleId={TITLE_ID}
      estudiante={estudiante}
      onClose={onClose}
    />
  );
}

/**
 * Ficha lateral (escritorio) o pantalla completa (móvil) de un estudiante.
 */
export default function EstudiantePanel({ selectedId, initialEstudiante, onClose }) {
  const bodyRef = useRef(null);
  const requestClose = () => (bodyRef.current ? bodyRef.current.requestClose() : onClose());

  return (
    <ResponsivePanel open={Boolean(selectedId)} onClose={requestClose} labelledBy={TITLE_ID} width={600}>
      {selectedId && (
        <PanelLoader
          key={selectedId}
          bodyRef={bodyRef}
          estudianteId={selectedId}
          initialEstudiante={initialEstudiante}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
