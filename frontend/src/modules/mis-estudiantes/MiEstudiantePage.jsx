/**
 * React Router
 */
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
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
import { useGetMiEstudianteQuery } from "./misEstudiantesApi";
import MiEstudianteBoletasSection from "./MiEstudianteBoletasSection";
import MiEstudianteNotasSection from "./MiEstudianteNotasSection";
import {
  CONDICION_VIVIENDA_LABELS,
  ESTADO_ESTUDIANTE_CONFIG,
  LATERALIDAD_LABELS,
  NACIONALIDAD_LABELS,
  PARENTESCO_LABELS,
  SECTOR_LABELS,
  SEXO_LABELS,
  TIPO_VIVIENDA_LABELS,
  ZONA_LABELS,
  formatBoolean,
  fullNameOf,
} from "./labels";

function DetailList({ title, rows }) {
  return (
    <Box>
      <SectionLabel>{title}</SectionLabel>
      <Box component="dl" sx={{ m: 0, borderTop: 1, borderColor: "divider" }}>
        {rows.map((row) => (
          <Box key={row.label} sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 0.25, sm: 2 }}
              sx={{ py: 1.4, justifyContent: "space-between" }}
            >
              <Typography variant="body2" color="textSecondary" component="dt">
                {row.label}
              </Typography>
              <Typography
                variant="body2"
                component="dd"
                sx={{
                  m: 0,
                  minWidth: 0,
                  overflowWrap: "anywhere",
                  fontWeight: row.value ? 500 : 400,
                  color: row.value ? "text.primary" : "text.secondary",
                  textAlign: { sm: "right" },
                }}
              >
                {row.value || "No registrado"}
              </Typography>
            </Stack>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/**
 * Ficha de solo lectura de un estudiante vinculado al representante en sesión
 * (`/gedure/mis-estudiantes/:id`).
 */
export default function MiEstudiantePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;
  const rawTab = searchParams.get("tab");
  const tab =
    rawTab === "calificaciones" ? "calificaciones" : rawTab === "boletas" ? "boletas" : "ficha";

  const handleTabChange = (_e, nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "ficha") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const { data: estudiante, isLoading, isError, error, refetch } = useGetMiEstudianteQuery(numericId, {
    skip: !validId,
  });

  const nombre = fullNameOf(estudiante);
  const seccionActual = formatInscripcionActual(estudiante?.inscripcion_actual);
  useTitleHook(nombre || "Estudiante");

  const notFound = !validId || (isError && error?.status === 404);

  return (
    <Box>
      <Button
        component={RouterLink}
        to="/gedure/mis-estudiantes"
        startIcon={<ArrowBackIcon />}
        color="inherit"
        size="small"
        sx={{ mb: 2, px: 0 }}
      >
        Volver a mis estudiantes
      </Button>

      {isLoading && (
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
            <Skeleton variant="circular" width={52} height={52} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width={220} height={32} />
              <Skeleton width={140} height={20} />
            </Box>
          </Stack>
          <Skeleton height={220} />
        </Stack>
      )}

      {!isLoading && notFound && (
        <EmptyState
          icon={SchoolOutlinedIcon}
          title="No se encontró este estudiante"
          text="El registro solicitado no existe o no está vinculado a tu cuenta."
        />
      )}

      {!isLoading && !notFound && (isError || !estudiante) && (
        <LoadError
          title="No se pudo cargar la ficha del estudiante"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      )}

      {!isLoading && estudiante && (
        <>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", minWidth: 0 }}>
            <Avatar
              aria-hidden
              sx={{
                width: 52,
                height: 52,
                fontSize: 17,
                fontWeight: 700,
                bgcolor: "primary.main",
                color: "primary.contrastText",
                flexShrink: 0,
              }}
            >
              {initialsOf(nombre)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.15 }}>
                {nombre}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.75, rowGap: 0.5 }}>
                <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                  {estudiante.nacionalidad}-{estudiante.cedula}
                </Typography>
                <Chip
                  size="small"
                  label={ESTADO_ESTUDIANTE_CONFIG[estudiante.estado]?.label ?? estudiante.estado}
                  color={ESTADO_ESTUDIANTE_CONFIG[estudiante.estado]?.color ?? "default"}
                  variant="outlined"
                />
                {seccionActual && (
                  <Chip size="small" label={seccionActual} color="primary" variant="outlined" />
                )}
                {estudiante.parentesco && (
                  <MarbeteTag color="default" variant="soft" holeColor="background.default">
                    {PARENTESCO_LABELS[estudiante.parentesco] ?? estudiante.parentesco}
                  </MarbeteTag>
                )}
                {estudiante.principal && (
                  <MarbeteTag color="primary" variant="solid" holeColor="background.default">
                    Principal
                  </MarbeteTag>
                )}
              </Stack>
            </Box>
          </Stack>

          <Tabs
            value={tab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ mt: 2.5, mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Ficha" value="ficha" />
            <Tab label="Calificaciones" value="calificaciones" />
            <Tab label="Boletas" value="boletas" />
          </Tabs>

          {tab === "calificaciones" ? (
            <MiEstudianteNotasSection estudianteId={numericId} />
          ) : tab === "boletas" ? (
            <MiEstudianteBoletasSection estudianteId={numericId} />
          ) : (
            <Stack spacing={4}>
            {estudiante.inscripcion_actual && (
              <DetailList
                title="Inscripción actual"
                rows={[
                  { label: "Periodo escolar", value: estudiante.inscripcion_actual.periodo_nombre },
                  {
                    label: "Sección",
                    value: [estudiante.inscripcion_actual.grado, estudiante.inscripcion_actual.letra].filter(Boolean).join(" "),
                  },
                  { label: "Plan / mención", value: estudiante.inscripcion_actual.plan },
                  ...(estudiante.inscripcion_actual.numero_lista
                    ? [{ label: "Número de lista", value: String(estudiante.inscripcion_actual.numero_lista) }]
                    : []),
                ]}
              />
            )}

            <DetailList
              title="Identificación"
              rows={[
                { label: "Cédula", value: `${estudiante.nacionalidad}-${estudiante.cedula}` },
                { label: "Nacionalidad", value: NACIONALIDAD_LABELS[estudiante.nacionalidad] ?? estudiante.nacionalidad },
                {
                  label: "Fecha de nacimiento",
                  value: `${formatDate(estudiante.fecha_nacimiento, "No registrada")} (${estudiante.edad} años)`,
                },
                { label: "Sexo", value: SEXO_LABELS[estudiante.sexo] ?? estudiante.sexo },
                ...(estudiante.nacionalidad === "V"
                  ? [{ label: "Estado de nacimiento", value: estudiante.estado_nacimiento }]
                  : []),
                { label: "Lugar de nacimiento", value: estudiante.lugar_nacimiento },
                { label: "Lateralidad", value: LATERALIDAD_LABELS[estudiante.lateralidad] ?? estudiante.lateralidad },
              ]}
            />

            <DetailList
              title="Vivienda y otros datos"
              rows={[
                { label: "Dirección", value: estudiante.direccion },
                { label: "Sector", value: SECTOR_LABELS[estudiante.sector] ?? estudiante.sector },
                { label: "Tipo de vivienda", value: TIPO_VIVIENDA_LABELS[estudiante.tipo_vivienda] ?? estudiante.tipo_vivienda },
                { label: "Zona", value: ZONA_LABELS[estudiante.zona] ?? estudiante.zona },
                {
                  label: "Condición de vivienda",
                  value: CONDICION_VIVIENDA_LABELS[estudiante.condicion_vivienda] ?? estudiante.condicion_vivienda,
                },
                { label: "Becado", value: formatBoolean(estudiante.becado) },
                { label: "Alojado", value: formatBoolean(estudiante.alojado) },
              ]}
            />

            <Box>
              <SectionLabel>Representantes vinculados</SectionLabel>
              {Array.isArray(estudiante.representantes) && estudiante.representantes.length > 0 ? (
                <Stack divider={<Divider />} sx={{ borderTop: 1, borderBottom: 1, borderColor: "divider" }}>
                  {estudiante.representantes.map((rep, idx) => (
                    <Stack
                      key={`${rep.name}-${idx}`}
                      direction="row"
                      spacing={1.5}
                      sx={{ py: 1.4, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {rep.name}
                      </Typography>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        <MarbeteTag color="default" variant="soft" holeColor="background.default">
                          {PARENTESCO_LABELS[rep.parentesco] ?? rep.parentesco}
                        </MarbeteTag>
                        {rep.principal && (
                          <MarbeteTag color="primary" variant="solid" holeColor="background.default">
                            Principal
                          </MarbeteTag>
                        )}
                      </Stack>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  Sin representantes registrados.
                </Typography>
              )}
            </Box>
          </Stack>
          )}
        </>
      )}
    </Box>
  );
}
