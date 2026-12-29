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
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ComputerOutlinedIcon from "@mui/icons-material/ComputerOutlined";
import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import SmartphoneOutlinedIcon from "@mui/icons-material/SmartphoneOutlined";
import TabletMacOutlinedIcon from "@mui/icons-material/TabletMacOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import LoadError from "../../components/ui/LoadError";
import { formatDateTime } from "../../components/utils/dates";

/**
 * Module
 */
import {
  useCerrarOtrasSesionesCuentaMutation,
  useCerrarSesionCuentaMutation,
  useGetSesionesCuentaQuery,
} from "./cuentaApi";

const CARD_SX = {
  p: { xs: 2, sm: 3 },
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "background.surface",
};

const DEVICE_META = {
  desktop: { Icon: ComputerOutlinedIcon, label: "Escritorio" },
  mobile: { Icon: SmartphoneOutlinedIcon, label: "Móvil" },
  tablet: { Icon: TabletMacOutlinedIcon, label: "Tableta" },
};

const DEFAULT_DEVICE_META = { Icon: DevicesOutlinedIcon, label: null };

/**
 * Lista de sesiones activas de la cuenta con cierre individual y cierre masivo
 * de las demás sesiones.
 */
export default function SesionesSection() {
  const { data: sesiones = [], isLoading, isError, refetch } = useGetSesionesCuentaQuery();
  const [cerrarSesion, { isLoading: closingOne }] = useCerrarSesionCuentaMutation();
  const [cerrarOtras, { isLoading: closingOthers }] = useCerrarOtrasSesionesCuentaMutation();

  const [singleConfirm, setSingleConfirm] = useState({ open: false, item: null });
  const [othersOpen, setOthersOpen] = useState(false);

  const otrasCount = sesiones.filter((s) => !s.actual).length;

  const handleCloseOne = async () => {
    if (!singleConfirm.item) return;
    try {
      await cerrarSesion(singleConfirm.item.id).unwrap();
      setSingleConfirm((prev) => ({ ...prev, open: false }));
    } catch {
      // Ya notificado.
    }
  };

  const handleCloseOthers = async () => {
    try {
      await cerrarOtras().unwrap();
      setOthersOpen(false);
    } catch {
      // Ya notificado.
    }
  };

  return (
    <Box sx={CARD_SX}>
      <Stack spacing={2}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
              Sesiones activas
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
              Dispositivos donde tu cuenta tiene una sesión abierta actualmente.
            </Typography>
          </Box>

          {otrasCount > 0 && (
            <Button
              variant="outlined"
              color="warning"
              size="small"
              onClick={() => setOthersOpen(true)}
              sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
            >
              Cerrar las demás sesiones
            </Button>
          )}
        </Stack>

        <Divider />

        {isLoading ? (
          <Stack spacing={1.25}>
            <Skeleton variant="rounded" height={64} />
            <Skeleton variant="rounded" height={64} />
          </Stack>
        ) : isError ? (
          <LoadError dense title="No pudimos cargar tus sesiones" onRetry={refetch} />
        ) : sesiones.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No hay sesiones activas para mostrar.
          </Typography>
        ) : (
          <Stack divider={<Divider />} spacing={0}>
            {sesiones.map((sesion) => {
              const { Icon, label: deviceLabel } = DEVICE_META[sesion.device] ?? DEFAULT_DEVICE_META;
              const ipText = sesion.ip ? `IP ${sesion.ip}` : "IP desconocida";
              const activityText = sesion.actual
                ? "Activa ahora"
                : `Última actividad: ${formatDateTime(sesion.last_used_at ?? sesion.created_at)}`;

              return (
                <Stack
                  key={sesion.id}
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{
                    py: 1.75,
                    justifyContent: "space-between",
                    alignItems: { sm: "center" },
                    minWidth: 0,
                  }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", minWidth: 0 }}>
                    <Icon
                      fontSize="small"
                      color={sesion.actual ? "primary" : "action"}
                      aria-hidden="true"
                      sx={{ mt: 0.35, flexShrink: 0 }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                          {sesion.name || "Sesión web"}
                        </Typography>
                        {sesion.actual && <Chip size="small" label="Sesión actual" color="primary" />}
                        {deviceLabel && <Chip size="small" label={deviceLabel} variant="outlined" />}
                        {sesion.remember && <Chip size="small" label="Recordar sesión" variant="outlined" />}
                      </Stack>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
                        {ipText} · {activityText}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                        Iniciada: {formatDateTime(sesion.created_at)}
                      </Typography>
                    </Box>
                  </Stack>

                  {!sesion.actual && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => setSingleConfirm({ open: true, item: sesion })}
                      sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
                    >
                      Cerrar sesión
                    </Button>
                  )}
                </Stack>
              );
            })}
          </Stack>
        )}
      </Stack>

      <ConfirmDialog
        open={singleConfirm.open}
        title="¿Cerrar esta sesión?"
        text={`Se cerrará la sesión «${singleConfirm.item?.name || "Sesión web"}» de forma inmediata.`}
        confirmLabel="Cerrar sesión"
        color="error"
        loading={closingOne}
        onConfirm={handleCloseOne}
        onClose={() => setSingleConfirm((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        open={othersOpen}
        title="¿Cerrar las demás sesiones?"
        text={`Se cerrarán ${otrasCount === 1 ? "la otra sesión activa" : `las otras ${otrasCount} sesiones activas`}. Tu sesión actual seguirá abierta.`}
        confirmLabel="Cerrar demás sesiones"
        color="warning"
        loading={closingOthers}
        onConfirm={handleCloseOthers}
        onClose={() => setOthersOpen(false)}
      />
    </Box>
  );
}
