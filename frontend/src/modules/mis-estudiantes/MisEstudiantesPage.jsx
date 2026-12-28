/**
 * React Router
 */
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Components
 */
import EmptyState from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import { formatDate } from "../../components/utils/dates";
import MarbeteTag from "../../components/ui/MarbeteTag";
import SectionLabel from "../../components/ui/SectionLabel";
import { initialsOf } from "../../hooks/auth/useSessionNav";
import useTitleHook from "../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { formatInscripcionActual } from "../academico/academicoLabels";
import { useGetMisEstudiantesQuery } from "./misEstudiantesApi";
import { ESTADO_ESTUDIANTE_CONFIG, PARENTESCO_LABELS, fullNameOf } from "./labels";

function CardsSkeleton() {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
        gap: 2,
      }}
    >
      {[0, 1].map((idx) => (
        <Box key={idx} sx={{ p: 2.5, border: 1, borderColor: "divider", borderRadius: 1.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2 }}>
            <Skeleton variant="circular" width={42} height={42} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width="60%" height={22} />
              <Skeleton width="35%" height={16} />
            </Box>
          </Stack>
          <Skeleton width="80%" height={20} />
        </Box>
      ))}
    </Box>
  );
}

/**
 * Listado de estudiantes vinculados a la persona en sesión
 * (`/gedure/mis-estudiantes`, solo lectura).
 */
export default function MisEstudiantesPage() {
  useTitleHook("Mis estudiantes");
  const { data: estudiantes = [], isLoading, isError, refetch } = useGetMisEstudiantesQuery();

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Familia · Representación</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Mis estudiantes
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Consulta la ficha y los datos registrados de los estudiantes vinculados a tu cuenta.
          </Typography>
        </Box>

        {!isLoading && !isError && (
          <Typography variant="caption" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
            {estudiantes.length === 1 ? "1 estudiante" : `${estudiantes.length} estudiantes`}
          </Typography>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading && <CardsSkeleton />}

      {!isLoading && isError && (
        <LoadError
          title="No se pudieron cargar tus estudiantes"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      )}

      {!isLoading && !isError && estudiantes.length === 0 && (
        <EmptyState
          icon={SchoolOutlinedIcon}
          title="Aún no tienes estudiantes vinculados"
          text="Cuando la administración vincule estudiantes a tu cuenta aparecerán aquí."
        />
      )}

      {!isLoading && !isError && estudiantes.length > 0 && (
        <Box
          data-tour="mis-estudiantes-lista"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
            gap: 2,
          }}
        >
          {estudiantes.map((estudiante) => {
            const nombre = fullNameOf(estudiante);
            const estadoCfg = ESTADO_ESTUDIANTE_CONFIG[estudiante.estado] ?? { label: estudiante.estado, color: "default" };
            const parentesco = PARENTESCO_LABELS[estudiante.parentesco] ?? estudiante.parentesco;
            const seccionActual = formatInscripcionActual(estudiante.inscripcion_actual);

            return (
              <Box
                key={estudiante.id}
                component={RouterLink}
                to={`/gedure/mis-estudiantes/${estudiante.id}`}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.75,
                  minWidth: 0,
                  p: 2.5,
                  textDecoration: "none",
                  color: "inherit",
                  border: 1,
                  borderColor: "divider",
                  borderLeftWidth: 3,
                  borderLeftColor: estudiante.principal ? "primary.main" : "divider",
                  borderRadius: 1.5,
                  bgcolor: "background.surface",
                  transition: "border-color 0.15s ease, background-color 0.15s ease",
                  "&:hover": {
                    bgcolor: "action.hover",
                    borderColor: "text.secondary",
                    borderLeftColor: "primary.main",
                  },
                }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
                    <Avatar
                      aria-hidden
                      sx={{
                        width: 42,
                        height: 42,
                        fontSize: 14,
                        fontWeight: 700,
                        bgcolor: "background.paper",
                        color: "primary.main",
                        border: 1,
                        borderColor: "divider",
                        flexShrink: 0,
                      }}
                    >
                      {initialsOf(nombre)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
                        {nombre}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                        {estudiante.nacionalidad}-{estudiante.cedula}
                      </Typography>
                    </Box>
                  </Stack>

                  <ChevronRightIcon color="action" fontSize="small" aria-hidden />
                </Stack>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.75 }}>
                  <Chip size="small" label={estadoCfg.label} color={estadoCfg.color} variant="outlined" />
                  {seccionActual && (
                    <Chip size="small" label={seccionActual} color="primary" variant="outlined" />
                  )}
                  {parentesco && (
                    <MarbeteTag color="default" variant="soft" holeColor="background.surface">
                      {parentesco}
                    </MarbeteTag>
                  )}
                  {estudiante.principal && (
                    <MarbeteTag color="primary" variant="solid" holeColor="background.surface">
                      Principal
                    </MarbeteTag>
                  )}
                </Stack>

                <Typography variant="caption" color="textSecondary">
                  {estudiante.edad} años · Nacido el {formatDate(estudiante.fecha_nacimiento, "No registrada")}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
