/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  ESTADO_IMPORTACION_META,
  TIPO_BY_VALUE,
  formatHistorialResumen,
} from "./importarMeta";

/**
 * Lista móvil en tarjetas para el historial de importaciones masivas.
 */
export default function ImportacionesMobileList({ items, onOpen }) {
  return (
    <Stack spacing={1.25}>
      {items.map((item) => {
        const estadoMeta = ESTADO_IMPORTACION_META[item.estado] ?? {
          label: item.estado,
          color: "default",
        };
        const tipoLabel = TIPO_BY_VALUE[item.tipo]?.label ?? item.tipo;

        return (
          <Box
            key={item.id}
            onClick={() => onOpen(item)}
            sx={{
              p: 2,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              bgcolor: "background.paper",
              cursor: "pointer",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
            >
              <ButtonBase
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen(item);
                }}
                sx={{ textAlign: "left", fontWeight: 600, fontSize: 14, color: "text.primary" }}
              >
                {item.nombre_original}
              </ButtonBase>
              <Chip
                size="small"
                label={estadoMeta.label}
                color={estadoMeta.color}
                variant="outlined"
                sx={{ flexShrink: 0 }}
              />
            </Stack>

            <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.75 }}>
              {tipoLabel} · {formatDateTime(item.created_at)} · {item.user?.name ?? "Sistema"}
            </Typography>

            <Typography
              variant="body2"
              color={item.estado === "fallida" ? "error" : "textSecondary"}
              sx={{ mt: 0.75 }}
            >
              {formatHistorialResumen(item)}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );
}
