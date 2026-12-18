/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import { useGetHistorialNotasInfiniteQuery } from "../notasApi";
import {
  ACCION_HISTORIAL_META,
  formatNombreEstudiante,
  formatValorHistorial,
} from "../notasLabels";

/**
 * Panel lateral con la bitácora inmutable de cambios (`notas_historial`),
 * paginada por cursor.
 */
export default function HistorialNotasDrawer({
  open,
  onClose,
  seccionId,
  materiaId,
  lapsoId,
  titulo = "Historial de cambios",
}) {
  const [alcance, setAlcance] = useState("planilla");
  const filtrarPlanilla = alcance === "planilla" && Boolean(materiaId || lapsoId);

  const queryArg = {
    seccionId,
    ...(filtrarPlanilla && materiaId ? { materia_id: materiaId } : {}),
    ...(filtrarPlanilla && lapsoId ? { lapso_id: lapsoId } : {}),
  };

  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useGetHistorialNotasInfiniteQuery(queryArg, { skip: !open || !seccionId });

  const items = data?.pages?.flatMap((p) => p.items) ?? [];

  return (
    <ResponsivePanel
      open={open}
      onClose={onClose}
      labelledBy="historial-notas-title"
      width={540}
    >
      <Box
        sx={{
          px: 3,
          py: 2,
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.surface",
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography id="historial-notas-title" variant="h6" component="h2" sx={{ fontWeight: 700 }}>
            {titulo}
          </Typography>
          <IconButton aria-label="Cerrar historial" onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>

        {(materiaId || lapsoId) && (
          <ToggleButtonGroup
            size="small"
            exclusive
            value={alcance}
            onChange={(_e, next) => {
              if (next) setAlcance(next);
            }}
            sx={{ mt: 1.5 }}
            aria-label="Alcance del historial"
          >
            <ToggleButton value="planilla">Esta planilla</ToggleButton>
            <ToggleButton value="seccion">Toda la sección</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", p: 3 }}>
        {isLoading && (
          <Stack spacing={1.5}>
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={88} />
          </Stack>
        )}

        {!isLoading && isError && (
          <LoadError title="No se pudo cargar el historial" onRetry={refetch} />
        )}

        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            icon={HistoryOutlinedIcon}
            title="Sin movimientos registrados"
            text="Aún no se han registrado cambios de calificaciones para este filtro."
          />
        )}

        {!isLoading && !isError && items.length > 0 && (
          <Stack spacing={1.5}>
            {items.map((entry) => {
              const meta = ACCION_HISTORIAL_META[entry.accion] ?? {
                label: entry.accion,
                color: "default",
              };

              return (
                <Box
                  key={entry.id}
                  sx={{
                    p: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1.25,
                    bgcolor: "background.surface",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 0.5 }}
                  >
                    <Chip label={meta.label} color={meta.color} size="small" />
                    <Typography variant="caption" color="textSecondary">
                      {formatDateTime(entry.created_at)}
                    </Typography>
                  </Stack>

                  {entry.estudiante && (
                    <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 700 }}>
                      {formatNombreEstudiante(entry.estudiante)}
                    </Typography>
                  )}

                  {(entry.materia || entry.lapso) && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {[entry.materia?.nombre, entry.lapso?.nombre].filter(Boolean).join(" · ")}
                    </Typography>
                  )}

                  <Divider sx={{ my: 1.25 }} />

                  <Stack spacing={0.5}>
                    {entry.valor_anterior && (
                      <Typography variant="caption" color="textSecondary">
                        Anterior: {formatValorHistorial(entry.valor_anterior)}
                      </Typography>
                    )}
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Nuevo: {formatValorHistorial(entry.valor_nuevo)}
                    </Typography>
                  </Stack>

                  {entry.motivo && (
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mt: 1,
                        p: 1,
                        borderRadius: 1,
                        bgcolor: "action.hover",
                      }}
                    >
                      Motivo: {entry.motivo}
                    </Typography>
                  )}

                  {entry.actor && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 1 }}>
                      Registrado por {entry.actor.name}
                    </Typography>
                  )}
                </Box>
              );
            })}

            {hasNextPage && (
              <Button
                variant="outlined"
                size="small"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                sx={{ alignSelf: "center" }}
              >
                {isFetchingNextPage ? "Cargando…" : "Cargar más movimientos"}
              </Button>
            )}
          </Stack>
        )}
      </Box>
    </ResponsivePanel>
  );
}
