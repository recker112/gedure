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
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PlayArrowOutlinedIcon from "@mui/icons-material/PlayArrowOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { formatDateRange } from "../../../components/utils/dates";

/**
 * Module
 */
import { ESTADO_LAPSO_META } from "../academicoLabels";
import {
  useAbrirCargaLapsoMutation,
  useActivarLapsoMutation,
  useCerrarCargaLapsoMutation,
  useCerrarLapsoMutation,
} from "../academicoApi";

/**
 * Fila de un lapso dentro de `PeriodoCard`, con controles explícitos de ciclo
 * de vida (`activar`, `abrir-carga`, `cerrar-carga`, `cerrar`) y edición.
 */
export default function LapsoRow({
  lapso,
  periodoActivo,
  puedeActivarse,
  canEdit,
  canAbrir,
  canCerrar,
  onEdit,
}) {
  const [confirmAction, setConfirmAction] = useState(null);

  const [activarLapso, { isLoading: activando }] = useActivarLapsoMutation();
  const [abrirCarga, { isLoading: abriendo }] = useAbrirCargaLapsoMutation();
  const [cerrarCarga, { isLoading: cerrandoCarga }] = useCerrarCargaLapsoMutation();
  const [cerrarLapso, { isLoading: cerrando }] = useCerrarLapsoMutation();

  const meta = ESTADO_LAPSO_META[lapso.estado] ?? { label: lapso.estado, color: "default" };
  const busy = activando || abriendo || cerrandoCarga || cerrando;

  const handleConfirm = async () => {
    if (confirmAction === "activar") {
      const res = await activarLapso(lapso.id);
      if (!res.error) setConfirmAction(null);
    } else if (confirmAction === "cerrar") {
      const res = await cerrarLapso(lapso.id);
      if (!res.error) setConfirmAction(null);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        alignItems: { md: "center" },
        justifyContent: "space-between",
        gap: 1.5,
        py: 1.5,
        px: 2,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Stack spacing={0.5} sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            {lapso.nombre}
          </Typography>
          <Chip label={meta.label} color={meta.color} size="small" variant="outlined" />
          {lapso.estado === "activo" && (
            <Chip
              label={lapso.carga_abierta ? "Carga abierta" : "Carga cerrada"}
              color={lapso.carga_abierta ? "warning" : "default"}
              size="small"
            />
          )}
        </Stack>
        <Typography variant="caption" color="textSecondary">
          {formatDateRange(lapso.fecha_inicio, lapso.fecha_fin)}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
        {periodoActivo && lapso.estado === "pendiente" && canAbrir && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PlayArrowOutlinedIcon />}
            disabled={!puedeActivarse || busy}
            onClick={() => setConfirmAction("activar")}
          >
            Activar lapso
          </Button>
        )}

        {lapso.estado === "activo" && !lapso.carga_abierta && canAbrir && (
          <Button
            size="small"
            variant="contained"
            startIcon={<LockOpenOutlinedIcon />}
            loading={abriendo}
            disabled={busy}
            onClick={() => abrirCarga(lapso.id)}
          >
            Abrir carga de notas
          </Button>
        )}

        {lapso.estado === "activo" && lapso.carga_abierta && canCerrar && (
          <Button
            size="small"
            variant="outlined"
            color="warning"
            startIcon={<LockOutlinedIcon />}
            loading={cerrandoCarga}
            disabled={busy}
            onClick={() => cerrarCarga(lapso.id)}
          >
            Cerrar carga
          </Button>
        )}

        {lapso.estado === "activo" && canCerrar && (
          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<CheckCircleOutlinedIcon />}
            disabled={busy}
            onClick={() => setConfirmAction("cerrar")}
          >
            Cerrar lapso
          </Button>
        )}

        {lapso.estado !== "cerrado" && canEdit && (
          <Tooltip title={`Editar ${lapso.nombre}`}>
            <IconButton
              size="small"
              aria-label={`Editar ${lapso.nombre}`}
              onClick={() => onEdit(lapso)}
              disabled={busy}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <ConfirmDialog
        open={confirmAction === "activar"}
        title={`Activar ${lapso.nombre}`}
        text="El lapso pasará a estado activo con la carga de notas cerrada hasta que decidas abrirla."
        confirmLabel="Activar lapso"
        loading={activando}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === "cerrar"}
        title={`Cerrar ${lapso.nombre}`}
        text="Esta acción no se puede deshacer. Se cerrará la carga de notas y no podrás volver a editar este lapso."
        confirmLabel="Cerrar lapso"
        color="error"
        loading={cerrando}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />
    </Box>
  );
}
