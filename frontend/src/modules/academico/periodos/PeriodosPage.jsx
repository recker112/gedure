/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetPeriodosQuery } from "../academicoApi";
import EditarLapsoDialog from "./EditarLapsoDialog";
import PeriodoCard from "./PeriodoCard";
import PeriodoPanel from "./PeriodoPanel";

/**
 * Pantalla de Periodos escolares y lapsos (`/gedure/academico`):
 * destaca arriba el periodo activo con sus controles de ciclo de vida y debajo
 * muestra borradores e historial cerrado.
 */
export default function PeriodosPage() {
  useTitleHook("Periodos y lapsos");

  const [panelState, setPanelState] = useState({ open: false, periodo: null });
  const [lapsoEdit, setLapsoEdit] = useState({ open: false, lapso: null, periodo: null });

  const can = useCanAccess();
  const canCreate = can({ permission: "academico.periodo.create" });
  const canUpdate = can({ permission: "academico.periodo.update" });
  const canDestroy = can({ permission: "academico.periodo.destroy" });
  const canAbrirLapso = can({ permission: "academico.lapso.abrir" });
  const canCerrarLapso = can({ permission: "academico.lapso.cerrar" });

  const { data: periodos = [], isLoading, isError, refetch } = useGetPeriodosQuery();

  const activo = periodos.find((p) => p.estado === "activo") ?? null;
  const borradores = periodos.filter((p) => p.estado === "borrador");
  const cerrados = periodos.filter((p) => p.estado === "cerrado");
  const hayActivo = Boolean(activo);

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "flex-end" }, justifyContent: "space-between" }}
      >
        <Box>
          <SectionLabel sx={{ mb: 0.5 }}>Administración · Académico</SectionLabel>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
            Periodos y lapsos
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
            Administra los periodos escolares del plantel y el ciclo de vida de sus 3 lapsos.
          </Typography>
        </Box>

        {canCreate && (
          <Button
            variant="contained"
            size="small"
            data-tour="academico-nuevo-periodo"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setPanelState({ open: true, periodo: null })}
            sx={{ alignSelf: { xs: "flex-start", sm: "flex-end" }, flexShrink: 0 }}
          >
            Nuevo periodo
          </Button>
        )}
      </Stack>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      {isLoading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={220} />
          <Skeleton variant="rounded" height={160} />
        </Stack>
      ) : isError ? (
        <LoadError title="No se pudieron cargar los periodos escolares" onRetry={refetch} />
      ) : periodos.length === 0 ? (
        <EmptyState
          icon={CalendarMonthOutlinedIcon}
          title="Aún no hay periodos escolares"
          description="Crea el primer periodo escolar para generar sus 3 lapsos y comenzar a organizar las secciones."
          action={
            canCreate ? (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddOutlinedIcon />}
                onClick={() => setPanelState({ open: true, periodo: null })}
              >
                Nuevo periodo
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Stack spacing={4} data-tour="academico-periodos">
          {activo && (
            <Stack spacing={1.5}>
              <SectionLabel>Periodo activo</SectionLabel>
              <PeriodoCard
                periodo={activo}
                hayOtroActivo={false}
                highlighted
                canUpdate={canUpdate}
                canDestroy={canDestroy}
                canAbrirLapso={canAbrirLapso}
                canCerrarLapso={canCerrarLapso}
                onEditPeriodo={(p) => setPanelState({ open: true, periodo: p })}
                onEditLapso={(lapso, p) => setLapsoEdit({ open: true, lapso, periodo: p })}
              />
            </Stack>
          )}

          {borradores.length > 0 && (
            <Stack spacing={1.5}>
              <SectionLabel>En borrador</SectionLabel>
              <Stack spacing={2}>
                {borradores.map((periodo) => (
                  <PeriodoCard
                    key={periodo.id}
                    periodo={periodo}
                    hayOtroActivo={hayActivo}
                    collapsible
                    defaultExpanded
                    canUpdate={canUpdate}
                    canDestroy={canDestroy}
                    canAbrirLapso={canAbrirLapso}
                    canCerrarLapso={canCerrarLapso}
                    onEditPeriodo={(p) => setPanelState({ open: true, periodo: p })}
                    onEditLapso={(lapso, p) => setLapsoEdit({ open: true, lapso, periodo: p })}
                  />
                ))}
              </Stack>
            </Stack>
          )}

          {cerrados.length > 0 && (
            <Stack spacing={1.5}>
              <SectionLabel>Historial cerrado ({cerrados.length})</SectionLabel>
              <Stack spacing={1.5}>
                {cerrados.map((periodo) => (
                  <PeriodoCard
                    key={periodo.id}
                    periodo={periodo}
                    hayOtroActivo={hayActivo}
                    collapsible
                    defaultExpanded={false}
                    canUpdate={canUpdate}
                    canDestroy={canDestroy}
                    canAbrirLapso={canAbrirLapso}
                    canCerrarLapso={canCerrarLapso}
                    onEditPeriodo={(p) => setPanelState({ open: true, periodo: p })}
                    onEditLapso={(lapso, p) => setLapsoEdit({ open: true, lapso, periodo: p })}
                  />
                ))}
              </Stack>
            </Stack>
          )}
        </Stack>
      )}

      <PeriodoPanel
        open={panelState.open}
        periodo={panelState.periodo}
        onClose={() => setPanelState({ open: false, periodo: null })}
      />

      <EditarLapsoDialog
        open={lapsoEdit.open}
        lapso={lapsoEdit.lapso}
        periodo={lapsoEdit.periodo}
        onClose={() => setLapsoEdit({ open: false, lapso: null, periodo: null })}
      />
    </Box>
  );
}
